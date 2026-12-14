import { visitDefinitions } from './maintenance-versions.js';
import { createHash } from 'node:crypto';
import { FieldValue, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { validDocumentId } from './inventory-scope.js';
import {
  emptyActivities,
  normalizeAnswers,
  type ActivityRequest,
  type ActivityRecord,
} from './maintenance-activities.js';

export function parseActivityRequest(fields: Record<string, unknown>): ActivityRequest {
  const { operation, visitaId, areaId, versionActividades, solicitudId } = fields;
  const invalid = () =>
    new HttpsError('invalid-argument', 'Revise las actividades y el motivo de No aplica.');
  if (!validDocumentId(visitaId) || !validDocumentId(areaId)) throw invalid();
  if (operation === 'readActivities' && Object.keys(fields).length === 3)
    return { operation, visitaId, areaId };
  const actividades = fields['actividades'];
  if (
    operation !== 'saveActivities' ||
    Object.keys(fields).length !== 6 ||
    !Array.isArray(actividades) ||
    actividades.length > 30 ||
    typeof versionActividades !== 'number' ||
    !Number.isSafeInteger(versionActividades) ||
    versionActividades < 0 ||
    typeof solicitudId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId)
  )
    throw invalid();
  return { operation, visitaId, areaId, versionActividades, solicitudId, actividades };
}
export async function activityRecord(
  tx: Transaction,
  visit: DocumentSnapshot,
  input: ActivityRequest,
  uid: string,
): Promise<ActivityRecord> {
  const version = visit.get('versionActividades'),
    stored = visit.get('actividades');
  const legacy = version === undefined && stored === undefined;
  const template = await visitDefinitions(tx, visit);
  const answers = legacy
    ? emptyActivities(template?.definiciones)
    : normalizeAnswers(stored, template?.definiciones);
  if (!answers || (!legacy && (!Number.isSafeInteger(version) || version < 1)))
    throw new HttpsError('failed-precondition', 'Revise la integridad del registro.');
  const record = {
    ...template,
    versionActividades: legacy ? 0 : (version as number),
    actividades: answers,
  };
  if (input.operation === 'readActivities') return record;
  const submitted = normalizeAnswers(input.actividades, template?.definiciones);
  if (!submitted)
    throw new HttpsError('invalid-argument', 'Revise las actividades y el motivo de No aplica.');
  const ref = visit.ref.collection('eventos').doc('actividades-' + input.solicitudId);
  const receipt = await tx.get(ref);
  const hash = createHash('sha256')
    .update(JSON.stringify([input.areaId, input.versionActividades, submitted]))
    .digest('hex');
  const conflict = () =>
    new HttpsError('failed-precondition', 'El registro cambió. Consulte la visita de nuevo.');
  if (receipt.exists) {
    if (receipt.get('operadorUid') !== uid || receipt.get('huella') !== hash) throw conflict();
    return record;
  }
  if (record.versionActividades !== input.versionActividades) throw conflict();
  const next = {
    versionActividades: record.versionActividades + 1,
    actividades: submitted,
  };
  const now = FieldValue.serverTimestamp();
  tx.update(visit.ref, { ...next, actividadesPor: uid, actividadesActualizadasEn: now });
  tx.create(ref, {
    accion: 'registrarActividades',
    operadorUid: uid,
    areaId: input.areaId,
    versionActividades: next.versionActividades,
    huella: hash,
    fechaRegistro: now,
  });
  return { ...next, ...template };
}
