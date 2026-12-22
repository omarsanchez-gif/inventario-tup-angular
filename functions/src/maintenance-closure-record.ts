import { accreditedDelivery, isOpenCustody } from './custody-evidence.js';
import { createHash } from 'node:crypto';
import { FieldValue, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { validDocumentId } from './inventory-scope.js';
import {
  completionForHolder,
  noticeMode,
  prepareCompletionNotice,
  recordedNotice,
} from './maintenance-notification.js';
import { maxObservationLength } from './maintenance-activities.js';
import { activityRecord } from './maintenance-activity-record.js';
import { releaseVisit } from './maintenance-capacity.js';
import {
  canConfirmAll,
  maxFindings,
  type ClosureDetails,
  type ClosureRequest,
  type Finding,
} from './maintenance-closure.js';
import { validVisitDate, type NoticeStatus } from './maintenance-schedule.js';
import { deliveryDay } from './responsiva-confirmation.js';

type Write = Exclude<ClosureRequest, { operation: 'readClosure' }>;
function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise la fecha, las observaciones y los hallazgos.');
}
function conflict(): never {
  throw new HttpsError(
    'failed-precondition',
    'La visita cambió. Consulte de nuevo antes de confirmar.',
  );
}
function note(value: unknown): value is string {
  return typeof value === 'string' && value.length <= maxObservationLength && !!value.trim();
}
export function parseClosure(fields: Record<string, unknown>): ClosureRequest {
  const {
    operation,
    visitaId,
    areaId,
    solicitudId,
    version,
    versionActividades,
    fechaRealizada,
    observaciones,
    hallazgos,
    indice,
    solucion,
  } = fields;
  const count = Object.keys(fields).length;
  if (!validDocumentId(visitaId) || !validDocumentId(areaId)) invalid();
  if (operation === 'readClosure' && count === 3) return { operation, visitaId, areaId };
  if (
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    typeof solicitudId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId)
  )
    invalid();
  const target = { visitaId, areaId, version, solicitudId };
  if (
    operation === 'resolveFinding' &&
    count === 7 &&
    typeof indice === 'number' &&
    Number.isSafeInteger(indice) &&
    indice >= 0 &&
    indice < maxFindings &&
    note(solucion)
  )
    return { ...target, operation, indice, solucion: solucion.trim() };
  if (
    operation === 'closeVisit' &&
    (Object.hasOwn(fields, 'sinAnomalias')
      ? count === 10 &&
        fields['sinAnomalias'] === true &&
        versionActividades === 0 &&
        Array.isArray(hallazgos) &&
        hallazgos.length === 0
      : count === 9) &&
    validVisitDate(fechaRealizada) &&
    fechaRealizada >= '0001-01-01' &&
    fechaRealizada <= deliveryDay(new Date()) &&
    typeof versionActividades === 'number' &&
    Number.isSafeInteger(versionActividades) &&
    versionActividades >= 0 &&
    typeof observaciones === 'string' &&
    observaciones.length <= maxObservationLength &&
    Array.isArray(hallazgos) &&
    hallazgos.length <= maxFindings &&
    hallazgos.every(note)
  )
    return {
      ...target,
      operation,
      versionActividades,
      fechaRealizada,
      ...(fields['sinAnomalias'] === true ? { sinAnomalias: true as const } : {}),
      observaciones: observaciones.trim(),
      hallazgos: hallazgos.map((item: string) => item.trim()),
    };
  return invalid();
}

async function receipt(tx: Transaction, visit: DocumentSnapshot, input: Write, uid: string) {
  const closing = input.operation === 'closeVisit';
  const ref = visit.ref
    .collection('eventos')
    .doc((closing ? 'cierre-' : 'solucion-') + input.solicitudId);
  const previous = await tx.get(ref);
  const huella = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  if (previous.exists) {
    if (previous.get('operadorUid') !== uid || previous.get('huella') !== huella) conflict();
    return null;
  }
  if (visit.get('version') !== input.version) conflict();
  const version = input.version + 1,
    stamp = FieldValue.serverTimestamp();
  return {
    version,
    stamp,
    ref,
    write(avisoCorreo?: NoticeStatus) {
      tx.create(ref, {
        accion: closing ? 'cerrarVisita' : 'resolverHallazgo',
        operadorUid: uid,
        areaId: input.areaId,
        huella,
        fechaRegistro: stamp,
        versionAnterior: input.version,
        version,
        ...(closing
          ? { avisoCorreo, ...(input.sinAnomalias ? { sinAnomalias: true } : {}) }
          : { indice: input.indice }),
      });
    },
  };
}
function record(tx: Transaction, visit: DocumentSnapshot, areaId: string) {
  return activityRecord(tx, visit, { operation: 'readActivities', visitaId: visit.id, areaId }, '');
}

export async function closeVisit(
  tx: Transaction,
  visit: DocumentSnapshot,
  asset: DocumentSnapshot,
  territory: DocumentSnapshot,
  input: Extract<ClosureRequest, { operation: 'closeVisit' }>,
  uid: string,
  tecnico: string,
  domain: string,
) {
  const area = territory.get('nombre');
  const current = await record(tx, visit, input.areaId);
  if (current.versionActividades !== input.versionActividades) conflict();
  if (input.sinAnomalias && (!canConfirmAll(current) || input.hallazgos.length)) conflict();
  const capture = input.sinAnomalias
    ? {
        ...current,
        versionActividades: 1,
        actividades: current.actividades.map((a) => ({ ...a, estado: 'realizada' as const })),
      }
    : current;
  if (capture.actividades.some((a) => a.estado === 'pendiente')) conflict();
  const event = await receipt(tx, visit, input, uid);
  if (!event || !area || !asset.get('placa')) conflict();
  // Resolve the open custody at commit time, independently of the invitation.
  const custodyId = asset.get('custodiaId');
  const custody =
    asset.get('asignado') === true && validDocumentId(custodyId)
      ? await tx.get(asset.ref.collection('custodias').doc(custodyId))
      : null;
  const activeCustody =
    custody && isOpenCustody(custody) && accreditedDelivery(custody) ? custody : null;
  const holder = activeCustody?.get('tipoDestino') === 'area' ? null : activeCustody;
  const personId = holder?.get('usuarioId');
  const user = validDocumentId(personId)
    ? await tx.get(visit.ref.firestore.collection('usuarios').doc(personId))
    : null;
  const recipient = holder ? { activo: user?.get('activo'), correo: user?.get('correo') } : null;
  const notice = prepareCompletionNotice(
    completionForHolder(
      input,
      { placa: asset.get('placa'), nombre: asset.get('nombre') ?? '' },
      recipient,
      domain,
    ),
    domain,
    noticeMode(
      process.env,
      {
        visitId: visit.id,
        visitBatch: visit.get('qaLote'),
        ownBooking:
          user?.get('uid') === uid &&
          visit.get('creadoPor') === uid &&
          visit.get('custodiaId') === custodyId &&
          visit.get('usuarioCustodioId') === personId,
        assetId: asset.id,
        assetBatch: asset.get('qaLote'),
        userBatch: user?.get('qaLote'),
        custodyBatch: holder?.get('qaLote'),
      },
      'cierre',
    ),
  );
  const hallazgos: Finding[] = input.hallazgos.map((descripcion) => ({
    descripcion,
    solucion: null,
  }));
  const details = {
    fechaRealizada: input.fechaRealizada,
    avisoCorreo: notice.status,
    tecnico,
    observaciones: input.observaciones,
    hallazgos,
  };
  const identified = user?.exists && holder;
  const cierre = {
    ...(identified && holder?.get('procedencia') === 'historica'
      ? { custodiaAcreditadaAlCerrar: true }
      : {}),
    usuarioCustodioId: identified ? user.id : null,
    custodiaId: activeCustody ? custodyId : null,
    areaDestinoId: activeCustody?.get('areaDestinoId') ?? null,
    campusDestinoId: activeCustody?.get('campusDestinoId') ?? null,
    ...details,
    areaId: input.areaId,
    area,
    campusId: territory.get('campusId') ?? null,
    placa: asset.get('placa'),
    equipo: asset.get('nombre') ?? '',
    custodio: holder ? holder.get('nombre') || asset.get('responsableNombre') || null : null,
    pendientes: hallazgos.length,
    total: hallazgos.length,
  };
  await releaseVisit(tx, visit.ref.firestore, visit.get('fechaProgramada'), visit.get('franja'));
  tx.update(asset.ref, { mantenimientoProgramadoId: FieldValue.delete() });
  tx.update(visit.ref, {
    estado: 'realizada',
    ...(input.sinAnomalias
      ? {
          actividades: capture.actividades,
          versionActividades: capture.versionActividades,
          actividadesPor: uid,
          actividadesActualizadasEn: event.stamp,
        }
      : {}),
    cierre,
    cerradoPor: uid,
    fechaCierre: event.stamp,
    version: event.version,
    actualizadoPor: uid,
    fechaActualizacion: event.stamp,
  });
  event.write(notice.status);
  const confirmation: ClosureDetails = { ...details, ...capture, version: event.version };
  return notice.status === 'procesando'
    ? { confirmation, mail: notice.mail, receipt: event.ref, closureRef: visit.ref }
    : confirmation;
}

// The area and identity at completion stay fixed, even if the equipment moves later.
export async function closedVisit(
  tx: Transaction,
  visit: DocumentSnapshot,
  input: ClosureRequest,
  uid: string,
  operator: string,
  areas: string[] | null,
): Promise<ClosureDetails> {
  const c = visit.get('cierre');
  if (
    visit.get('estado') !== 'realizada' ||
    c?.areaId !== input.areaId ||
    (areas && !areas.includes(input.areaId))
  )
    throw new HttpsError('not-found', 'Mantenimiento no disponible.');
  const capture = await record(tx, visit, input.areaId);
  const details: ClosureDetails = {
    ...capture,
    version: visit.get('version'),
    tecnico: c.tecnico,
    avisoCorreo: recordedNotice(c.avisoCorreo),
    fechaRealizada: c.fechaRealizada,
    observaciones: c.observaciones,
    hallazgos: c.hallazgos,
  };
  if (input.operation === 'readClosure') return details;
  const event = await receipt(tx, visit, input, uid);
  if (!event) return details;
  if (input.operation !== 'resolveFinding') conflict();
  const selected = details.hallazgos[input.indice];
  if (!selected || selected.solucion !== null) conflict();
  const hallazgos = details.hallazgos.slice();
  hallazgos[input.indice] = {
    ...selected,
    solucion: input.solucion,
    resueltoPor: operator,
    fechaResolucion: deliveryDay(new Date()),
  };
  tx.update(visit.ref, {
    'cierre.hallazgos': hallazgos,
    'cierre.pendientes': hallazgos.filter((h) => h.solucion === null).length,
    version: event.version,
    actualizadoPor: uid,
    fechaActualizacion: event.stamp,
  });
  event.write();
  return { ...details, hallazgos, version: event.version };
}
