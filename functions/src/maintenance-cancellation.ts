import { createHash } from 'node:crypto';
import {
  FieldValue,
  type DocumentData,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { releaseVisit } from './maintenance-capacity.js';
import { validVisitDate } from './maintenance-schedule.js';
import type { CancelVisit } from './maintenance-overview.js';

function conflict(): never {
  throw new HttpsError('failed-precondition', 'La visita cambió. Vuelva a consultar la agenda.');
}
export function parseCancellation(fields: Record<string, unknown>): CancelVisit {
  const { visitaId, areaId, version, versionActividades, solicitudId, motivo } = fields;
  if (
    Object.keys(fields).length !== 7 ||
    !validDocumentId(visitaId) ||
    !validDocumentId(areaId) ||
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    version >= Number.MAX_SAFE_INTEGER ||
    typeof versionActividades !== 'number' ||
    !Number.isSafeInteger(versionActividades) ||
    versionActividades < 0 ||
    typeof solicitudId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId) ||
    typeof motivo !== 'string' ||
    !motivo.trim() ||
    motivo.length > 500
  )
    throw new HttpsError('invalid-argument', 'Revise la visita y el motivo de cancelación.');
  return {
    operation: 'cancelVisit',
    visitaId,
    areaId,
    version,
    versionActividades,
    solicitudId,
    motivo: motivo.trim(),
  };
}

export async function cancelVisit(
  db: Firestore,
  tx: Transaction,
  input: CancelVisit,
  uid: string,
  profile: DocumentData,
) {
  const { areaId, version, versionActividades, motivo } = input;
  const permitted = (action: 'ver' | 'programar' | 'registrar') =>
    canonicalPermissionFromData(profile, 'mantenimientos', action);
  if (
    !permitted('ver') ||
    !permitted('programar') ||
    (profile['rol'] !== 'admin' && !assignedAreas(profile['areaIds']).includes(areaId))
  )
    throw new HttpsError('permission-denied', 'Acceso denegado.');
  const ref = db.collection('mantenimientos').doc(input.visitaId);
  const receipt = ref.collection('eventos').doc('cancelar-' + input.solicitudId);
  const [visit, prior] = await tx.getAll(ref, receipt);
  const id = visit?.get('activoId');
  if (!visit?.exists || !validDocumentId(id)) conflict();
  const asset = await tx.get(db.collection('activos').doc(id));
  if (asset.get('areaId') !== areaId) conflict();
  if ((visit.get('versionActividades') || visit.get('actividades')) && !permitted('registrar'))
    throw new HttpsError('permission-denied', 'Se requiere Registrar para cancelar con avances.');
  const huella = createHash('sha256')
    .update(JSON.stringify([uid, areaId, version, versionActividades, motivo]))
    .digest('hex');
  const result = { cancelada: true };
  if (prior?.exists) {
    if (prior.get('huella') !== huella || visit.get('estado') !== 'cancelada') conflict();
    return result;
  }
  const fecha = visit.get('fechaProgramada');
  if (
    asset.get('mantenimientoProgramadoId') !== ref.id ||
    visit.get('estado') !== 'programada' ||
    visit.get('version') !== version ||
    (visit.get('versionActividades') ?? 0) !== versionActividades ||
    !validVisitDate(fecha)
  )
    conflict();
  const area = await tx.get(db.collection('areas').doc(areaId));
  const stamp = FieldValue.serverTimestamp();
  const cancelacion = {
    areaId,
    campusId: area.get('campusId') ?? null,
    area: area.get('nombre') ?? null,
    operadorUid: uid,
    motivo,
    fechaRegistro: stamp,
    solicitudId: input.solicitudId,
  };
  await releaseVisit(tx, db, fecha, visit.get('franja'));
  tx.create(receipt, {
    ...cancelacion,
    accion: 'cancelar',
    huella,
    versionAnterior: version,
    version: version + 1,
    versionActividades,
    fechaAnterior: fecha,
    franjaAnterior: visit.get('franja') ?? null,
    respuestaAnterior: visit.get('respuestaInvitacion') ?? null,
  });
  tx.update(ref, {
    estado: 'cancelada',
    cancelacion,
    version: version + 1,
    invitacionId: null,
    actualizadoPor: uid,
    fechaActualizacion: stamp,
  });
  tx.update(asset.ref, { mantenimientoProgramadoId: FieldValue.delete() });
  return result;
}
