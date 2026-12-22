import { randomBytes, createHash } from 'node:crypto';
import {
  FieldValue,
  type DocumentData,
  type DocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { validDocumentId } from './inventory-scope.js';
import { validVisitDate } from './maintenance-schedule.js';
import { validInterval } from './maintenance-hours.js';
import { address, finishNotice, noticeMode, prepareNotice } from './maintenance-notification.js';
import { deliverMaintenanceMail } from './maintenance-gmail.js';

function changed(): never {
  throw new HttpsError(
    'failed-precondition',
    'La agenda cambió. Revise la visita antes de confirmar.',
  );
}

export async function visitImpact(tx: Transaction, asset: DocumentSnapshot, profile: DocumentData) {
  const id = asset.get('mantenimientoProgramadoId');
  if (id == null) return null;
  if (!validDocumentId(id)) changed();
  const visit = await tx.get(asset.ref.firestore.collection('mantenimientos').doc(id));
  const version = visit.get('version'),
    activities = visit.get('versionActividades') ?? 0;
  if (
    !visit.exists ||
    visit.get('estado') !== 'programada' ||
    visit.get('activoId') !== asset.id ||
    !validVisitDate(visit.get('fechaProgramada')) ||
    (visit.get('franja') != null && !validInterval(visit.get('franja'))) ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    version >= Number.MAX_SAFE_INTEGER ||
    !Number.isSafeInteger(activities) ||
    activities < 0
  )
    changed();
  // Legacy replies overwrote actualizadoPor. Recover the scheduler from the last booking only.
  let scheduler = visit.get('programadoPor');
  if (scheduler == null && visit.get('respuestaInvitacion') != null) {
    const events = await tx.get(
      visit.ref
        .collection('eventos')
        .where('accion', 'in', ['programar', 'reprogramar'])
        .select('operadorUid', 'version'),
    );
    scheduler =
      events.docs.sort((a, b) => b.get('version') - a.get('version'))[0]?.get('operadorUid') ??
      null;
  } else scheduler ??= visit.get('actualizadoPor') ?? visit.get('creadoPor') ?? null;
  const canReview =
    canonicalPermissionFromData(profile, 'mantenimientos', 'ver') &&
    canonicalPermissionFromData(profile, 'mantenimientos', 'registrar');
  const token = createHash('sha256')
    .update(
      JSON.stringify([
        asset.id,
        asset.get('versionEstado'),
        asset.get('areaDestinoId'),
        id,
        version,
        activities,
        visit.updateTime,
        profile['uid'],
      ]),
    )
    .digest('hex');
  const review =
    activities > 0 || visit.get('actividades') != null || asset.get('areaDestinoId') != null;
  return {
    visit,
    version,
    activities,
    scheduler,
    info: {
      token,
      review,
      canReview,
      ...(canReview
        ? { fecha: visit.get('fechaProgramada'), franja: visit.get('franja') ?? null }
        : {}),
    },
  };
}

type Impact = NonNullable<Awaited<ReturnType<typeof visitImpact>>>;

export function changeVisitHolder(
  tx: Transaction,
  impact: Impact,
  asset: DocumentSnapshot,
  input: {
    operator: string;
    requestId: string;
    custody: string | null;
    person: DocumentSnapshot | null;
    physical: boolean;
    reviewed: boolean;
    domain: string;
  },
) {
  const { visit, version, activities, info } = impact;
  const review = info.review || input.physical;
  if (review && !info.canReview)
    throw new HttpsError('permission-denied', 'Se requiere revisión de un técnico autorizado.');
  if (review && !input.reviewed) changed();
  const { person, custody, domain, requestId } = input;
  const invitation = randomBytes(24).toString('hex');
  const booking = {
    operation: 'save' as const,
    activoId: asset.id,
    visitaId: null,
    version,
    fecha: visit.get('fechaProgramada'),
    franja: visit.get('franja'),
    solicitudId: requestId,
  };
  const notice = prepareNotice(
    booking,
    { placa: asset.get('placa') ?? '', nombre: asset.get('nombre') ?? '' },
    person ? { activo: person.get('activo'), correo: person.get('correo') } : null,
    domain,
    noticeMode(
      process.env,
      {
        assetId: asset.id,
        assetBatch: asset.get('qaLote'),
        userBatch: person?.get('qaLote'),
        custodyBatch: null,
      },
      version,
    ),
    invitation,
  );
  const receipt = visit.ref.collection('eventos').doc('custodia-' + requestId);
  const context = {
    custodiaId: custody,
    usuarioCustodioId: person?.id ?? null,
    areaId: asset.get('areaId'),
  };
  const stamp = FieldValue.serverTimestamp();
  tx.create(receipt, {
    ...context,
    accion: 'cambiarCustodia',
    operadorUid: input.operator,
    versionAnterior: version,
    version: version + 1,
    versionActividades: activities,
    revisionTecnica: review ? input.operator : null,
    custodiaAnterior: visit.get('custodiaId') ?? null,
    respuestaAnterior: visit.get('respuestaInvitacion') ?? null,
    fechaRegistro: stamp,
    avisoCorreo: notice.status,
  });
  tx.update(visit.ref, {
    programadoPor: impact.scheduler,
    ...context,
    invitacionId:
      notice.status === 'procesando' || notice.status === 'simulado' ? invitation : null,
    respuestaInvitacion: null,
    version: version + 1,
    fechaActualizacion: stamp,
  });
  if (notice.status !== 'procesando' || !person) return;
  // Only the transaction that created this receipt can attempt delivery.
  return async () => {
    const db = asset.ref.firestore;
    await finishNotice(
      notice.mail,
      async (mail) => {
        const [latest, current, user, link] = await db.getAll(
          visit.ref,
          asset.ref,
          person.ref,
          asset.ref.collection('custodias').doc(custody!),
        );
        if (
          latest?.get('invitacionId') !== invitation ||
          latest.get('estado') !== 'programada' ||
          latest.get('respuestaInvitacion') != null ||
          current?.get('custodiaId') !== custody ||
          current?.get('mantenimientoProgramadoId') !== visit.id ||
          link?.get('usuarioId') !== person.id ||
          link?.get('fechaDevolucion') ||
          user?.get('activo') !== true ||
          address(user.get('correo'), domain) !== mail.to
        )
          return 'deshabilitado';
        return deliverMaintenanceMail(mail);
      },
      async (status) => {
        await receipt.update({ avisoCorreo: status, fechaAviso: FieldValue.serverTimestamp() });
      },
    );
  };
}
