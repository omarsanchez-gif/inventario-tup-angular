import { createHash } from 'node:crypto';
import { type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { validDocumentId } from './inventory-scope.js';
export function requireDestination(scope: string[] | null, id: unknown) {
  if (!validDocumentId(id) || (scope && !scope.includes(id)))
    throw new HttpsError('permission-denied', 'Se requiere cobertura sobre el destino físico.');
}
function physicalLabel(area: DocumentSnapshot, campus: DocumentSnapshot | undefined) {
  if (
    area.get('activo') !== true ||
    campus?.get('activo') !== true ||
    !validDocumentId(area.get('campusId'))
  )
    return null;
  const name = area.get('nombre'),
    code = campus.get('codigo');
  if (typeof name !== 'string' || !name.trim() || typeof code !== 'string' || !code.trim())
    return null;
  const revisionDestino = createHash('sha256')
    .update(JSON.stringify([area.id, name, campus.id, code, campus.get('nombre')]))
    .digest('hex');
  return { revisionDestino, id: area.id, nombre: name as string, campus: code as string };
}
export async function physicalOptions(db: Firestore, tx: Transaction, scope: string[] | null) {
  if (scope?.length === 0) return { items: [] };
  const areas = scope
    ? await tx.getAll(...scope.map((id) => db.collection('areas').doc(id)))
    : (await tx.get(db.collection('areas').where('activo', '==', true).limit(501))).docs;
  if (areas.length > 500)
    throw new HttpsError('resource-exhausted', 'Revise la capacidad de Áreas.');
  const ids = [...new Set(areas.map((a) => a.get('campusId')).filter(validDocumentId))];
  const campuses = new Map(
    (ids.length ? await tx.getAll(...ids.map((id) => db.collection('campus').doc(id))) : []).map(
      (c) => [c.id, c],
    ),
  );
  return {
    items: areas
      .flatMap((a) => physicalLabel(a, campuses.get(a.get('campusId'))) ?? [])
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.campus.localeCompare(b.campus)),
  };
}
export async function destination(
  db: Firestore,
  tx: Transaction,
  scope: string[] | null,
  physical: boolean,
  id: string,
) {
  if (physical) requireDestination(scope, id);
  const doc = await tx.get(db.collection(physical ? 'areas' : 'usuarios').doc(id));
  const campusId = doc.get('campusId');
  const campus =
    physical && validDocumentId(campusId)
      ? await tx.get(db.collection('campus').doc(campusId))
      : undefined;
  const place = physical ? physicalLabel(doc, campus) : null;
  const nombre = place ? 'Área · ' + place.campus + ' · ' + place.nombre : doc.get('nombre');
  if (
    doc.get('activo') !== true ||
    (physical && !place) ||
    typeof nombre !== 'string' ||
    !nombre.trim()
  )
    throw new HttpsError('failed-precondition', 'El destinatario no está disponible.');
  return {
    doc,
    nombre,
    revisionDestino: place?.revisionDestino,
    fields: {
      tipoDestino: physical ? 'area' : 'persona',
      usuarioId: physical ? null : id,
      areaDestinoId: physical ? id : null,
      campusDestinoId: physical ? campusId : null,
    },
  };
}
