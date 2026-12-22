import { isOpenCustody } from './custody-evidence.js';
import { FieldValue, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import type { AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, inventoryViewTypes, validDocumentId } from './inventory-scope.js';
import { invitationSlots, reserve } from './maintenance-capacity.js';
import { validInterval, visitCanBeAnswered } from './maintenance-hours.js';
import {
  validInvitationId,
  type InvitationRequest,
  type InvitationView,
} from './maintenance-invitation.js';
import { address, noticeMode, prepareReplyNotice } from './maintenance-notification.js';
import { validVisitDate } from './maintenance-schedule.js';
import { deliveryDay } from './responsiva-confirmation.js';

function unavailable(): never {
  throw new HttpsError('not-found', 'Invitación no disponible.');
}
function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise los datos de la invitación.');
}
export function parseInvitation(data: unknown): InvitationRequest | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const { operation, invitacionId, fecha, franja, revisionHorario } = data as Record<
    string,
    unknown
  >;
  if (
    operation !== 'viewInvitation' &&
    operation !== 'acceptInvitation' &&
    operation !== 'moveInvitation' &&
    operation !== 'invitationSlots'
  )
    return null;
  if (!validInvitationId(invitacionId)) invalid();
  const n = Object.keys(data).length;
  if (operation === 'viewInvitation' || operation === 'acceptInvitation') {
    if (n !== 2) invalid();
    return { operation, invitacionId };
  }
  if (!validVisitDate(fecha)) invalid();
  if (n === 3) return { operation, invitacionId, fecha };
  if (
    operation === 'moveInvitation' &&
    n === 5 &&
    validInterval(franja) &&
    typeof revisionHorario === 'number' &&
    Number.isSafeInteger(revisionHorario) &&
    revisionHorario > 0
  )
    return { operation, invitacionId, fecha, franja, revisionHorario };
  return invalid();
}

async function schedulerAddress(
  tx: Transaction,
  db: Firestore,
  uid: unknown,
  areaId: string,
  domain: string,
) {
  if (typeof uid !== 'string' || !uid.trim()) return null;
  const users = await tx.get(db.collection('usuarios').where('uid', '==', uid).limit(2));
  const user = users.size === 1 ? users.docs[0]?.data() : undefined;
  if (
    !user ||
    user['qaLote'] != null ||
    !canonicalPermissionFromData(user, 'mantenimientos', 'ver') ||
    !canonicalPermissionFromData(user, 'mantenimientos', 'programar') ||
    (user['rol'] !== 'admin' && !assignedAreas(user['areaIds']).includes(areaId))
  )
    return null;
  return address(user['correo'], domain);
}

// The reference locates one invitation. It never substitutes for the current holder's identity.
export async function respondToInvitation(
  db: Firestore,
  input: InvitationRequest,
  identity: AdminIdentity,
  email: string | null,
  domain: string,
) {
  const { operation, invitacionId } = input;
  const readOnly = operation === 'viewInvitation' || operation === 'invitationSlots';
  return db.runTransaction(
    async (tx) => {
      const users = await tx.get(
        db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
      );
      const profile = users.docs[0];
      if (
        !identity.authorized ||
        users.size !== 1 ||
        !profile ||
        profile.get('activo') !== true ||
        (identity.role !== 'admin' && identity.role !== 'usuario') ||
        profile.get('rol') !== identity.role ||
        !email ||
        address(profile.get('correo'), domain) !== email
      ) {
        throw new HttpsError('permission-denied', 'Se requiere una sesión institucional activa.');
      }
      const invitations = await tx.get(
        db.collection('mantenimientos').where('invitacionId', '==', invitacionId).limit(2),
      );
      const visit = invitations.docs[0];
      if (
        invitations.size !== 1 ||
        !visit ||
        visit.get('estado') !== 'programada' ||
        visit.get('usuarioCustodioId') !== profile.id
      )
        unavailable();
      const assetId = visit.get('activoId'),
        custodyId = visit.get('custodiaId'),
        categoryId = process.env['MANTENIMIENTO_CATEGORIA_ID'];
      if (!validDocumentId(assetId) || !validDocumentId(custodyId) || !validDocumentId(categoryId))
        unavailable();
      const ref = db.collection('activos').doc(assetId);
      const [asset, custody] = await tx.getAll(ref, ref.collection('custodias').doc(custodyId));
      if (!asset?.exists || !custody?.exists) unavailable();
      const areaId = asset.get('areaId'),
        modelId = asset.get('modeloId');
      if (
        asset.get('asignado') !== true ||
        asset.get('custodiaId') !== custodyId ||
        asset.get('mantenimientoProgramadoId') !== visit.id ||
        custody.get('usuarioId') !== profile.id ||
        !isOpenCustody(custody) ||
        custody.get('tipoDestino') === 'area' ||
        !inventoryViewTypes('activo').includes(asset.get('tipoEstado')) ||
        !validDocumentId(modelId) ||
        !validDocumentId(areaId)
      )
        unavailable();
      const [model, category, area] = await tx.getAll(
        db.collection('modelos_activos').doc(modelId),
        db.collection('categorias').doc(categoryId),
        db.collection('areas').doc(areaId),
      );
      if (!category?.exists || !area?.exists || model?.get('categoriaId') !== categoryId)
        unavailable();
      const fecha = visit.get('fechaProgramada'),
        franja = visit.get('franja'),
        version = visit.get('version');
      const respuesta = visit.get('respuestaInvitacion');
      const now = new Date(),
        hoy = deliveryDay(now);
      if (
        !Number.isSafeInteger(version) ||
        version < 1 ||
        !validVisitDate(fecha) ||
        (franja !== undefined && !validInterval(franja)) ||
        !visitCanBeAnswered(fecha, franja, hoy, now) ||
        (respuesta !== null && respuesta !== 'aceptada' && respuesta !== 'cambiada')
      )
        unavailable();
      const view: InvitationView = {
        placa: asset.get('placa'),
        equipo: asset.get('nombre') ?? '',
        fecha,
        ...(franja ? { franja } : {}),
        hoy,
        respuesta,
      };
      if (operation === 'viewInvitation') return view;
      if (respuesta) {
        if (
          (operation === 'acceptInvitation' && respuesta === 'aceptada') ||
          (operation === 'moveInvitation' &&
            respuesta === 'cambiada' &&
            input.fecha === fecha &&
            input.franja === franja &&
            input.revisionHorario === visit.get('revisionHorario'))
        )
          return view;
        throw new HttpsError('already-exists', 'Esta invitación ya tiene una respuesta.');
      }
      const prior = { id: visit.id, fecha, franja, version };
      if (operation === 'invitationSlots') return invitationSlots(tx, db, input.fecha, prior, now);
      const moving = operation === 'moveInvitation';
      if (moving) {
        if (
          input.fecha < hoy ||
          (input.fecha === hoy && !input.franja) ||
          (input.fecha === fecha && input.franja === franja)
        )
          invalid();
      }
      const next: InvitationView = { ...view, respuesta: moving ? 'cambiada' : 'aceptada' };
      if (moving) {
        next.fecha = input.fecha;
        if (input.franja) next.franja = input.franja;
        else delete next.franja;
      }
      // While a reply is pending, the last schedule writer issued this invitation.
      // Read the canonical profile before reserve() writes the capacity documents.
      const notice = prepareReplyNotice(
        next,
        await schedulerAddress(
          tx,
          db,
          visit.get('programadoPor') === undefined
            ? visit.get('actualizadoPor')
            : visit.get('programadoPor'),
          areaId,
          domain,
        ),
        domain,
        noticeMode(
          process.env,
          {
            assetId: asset.id,
            assetBatch: asset.get('qaLote'),
            userBatch: profile.get('qaLote'),
            ownBooking: visit.get('actualizadoPor') === identity.uid,
            custodyBatch: custody.get('qaLote'),
          },
          moving ? 'cambiada' : 'aceptada',
        ),
        moving ? view : undefined,
      );
      if (moving) await reserve(tx, db, input, prior);
      const stamp = FieldValue.serverTimestamp();
      tx.update(visit.ref, {
        programadoPor:
          visit.get('programadoPor') === undefined
            ? (visit.get('actualizadoPor') ?? visit.get('creadoPor') ?? null)
            : visit.get('programadoPor'),
        respuestaInvitacion: next.respuesta,
        version: version + 1,
        fechaActualizacion: stamp,
        actualizadoPor: identity.uid,
        ...(moving
          ? {
              fechaProgramada: input.fecha,
              franja: input.franja ?? FieldValue.delete(),
              revisionHorario: input.revisionHorario ?? FieldValue.delete(),
            }
          : {}),
      });
      const receipt = visit.ref.collection('eventos').doc('respuesta-' + invitacionId);
      tx.create(receipt, {
        avisoCorreo: notice.status,
        accion: moving ? 'cambiarHorario' : 'aceptarVisita',
        operadorUid: identity.uid,
        usuarioCustodioId: profile.id,
        areaId,
        custodiaId: custodyId,
        fechaAnterior: fecha,
        fechaNueva: next.fecha,
        franjaAnterior: franja ?? null,
        franjaNueva: next.franja ?? null,
        revisionHorario: (moving ? input.revisionHorario : visit.get('revisionHorario')) ?? null,
        versionAnterior: version,
        version: version + 1,
        fechaRegistro: stamp,
      });
      return notice.status === 'procesando'
        ? { confirmation: next, mail: notice.mail, receipt }
        : next;
    },
    readOnly ? { readOnly: true } : { readOnly: false },
  );
}
