import { createHash } from 'node:crypto';
import {
  FieldValue,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { inventoryParents, parseDraft } from './inventory-create.js';
import { validDocumentId } from './inventory-scope.js';

const editable = [
  'nombre',
  'areaId',
  'modeloId',
  'estado',
  'numeroSerie',
  'notas',
  'precioCompra',
  'fechaCompra',
  'fechaVerificacion',
  'asignado',
] as const;

export function editValues(asset: DocumentData) {
  return Object.fromEntries(editable.map((key) => [key, asset[key] ?? null]));
}
export function parseEditDraft(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new HttpsError('invalid-argument', 'Revise la ficha del activo.');
  const data = raw as Record<string, unknown>;
  if (
    Object.keys(data).length !== editable.length ||
    !editable.every((key) => Object.hasOwn(data, key)) ||
    (data['asignado'] !== null && typeof data['asignado'] !== 'boolean')
  )
    throw new HttpsError('invalid-argument', 'Revise los campos del activo.');
  return { ...parseDraft(data), asignado: data['asignado'] };
}
function inconsistent(): never {
  throw new HttpsError('failed-precondition', 'Los catálogos o sus contadores requieren revisión.');
}
async function counterMove(
  db: Firestore,
  tx: Transaction,
  collection: string,
  oldId: unknown,
  next: DocumentSnapshot,
) {
  if (oldId === next.id) return [];
  if (!validDocumentId(oldId)) inconsistent();
  const old = await tx.get(db.collection(collection).doc(oldId));
  const from = old.get('cantidadActivos'),
    to = next.get('cantidadActivos');
  if (
    !Number.isSafeInteger(from) ||
    from < 1 ||
    !Number.isSafeInteger(to) ||
    to < 0 ||
    to >= Number.MAX_SAFE_INTEGER
  )
    inconsistent();
  return [
    { ref: old.ref, count: from - 1 },
    { ref: next.ref, count: to + 1 },
  ];
}

export async function saveAssetEdit(
  db: Firestore,
  tx: Transaction,
  asset: DocumentSnapshot,
  source: DocumentSnapshot,
  scope: string[] | null,
  uid: string,
  version: number,
  input: { draft: ReturnType<typeof parseEditDraft>; expectedVersion: number; solicitudId: string },
) {
  const draft = input.draft;
  if (scope && !scope.includes(draft.areaId))
    throw new HttpsError('permission-denied', 'No tiene acceso al área de destino.');
  const event = asset.ref.collection('cambios_estado').doc(input.solicitudId);
  const prior = (await tx.get(event)).data();
  const hash = createHash('sha256').update(JSON.stringify(draft)).digest('hex');
  const result = { id: asset.id, view: draft.tipoEstado === 'archived' ? 'historico' : 'activo' };
  if (
    prior &&
    prior['uid'] === uid &&
    prior['huella'] === hash &&
    prior['version'] === input.expectedVersion + 1 &&
    (!scope || scope.includes(prior['areaAnterior']))
  )
    return result;
  if (prior || input.expectedVersion !== version)
    throw new HttpsError('failed-precondition', 'La ficha cambió. Vuelva a abrir la edición.');
  if ((asset.get('asignado') ?? null) !== draft.asignado)
    throw new HttpsError(
      'failed-precondition',
      'Use la acción de entrega o devolución para cambiar la asignación.',
    );
  if (asset.get('custodiaId') && draft.tipoEstado === 'archived')
    throw new HttpsError('failed-precondition', 'Registre la devolución antes de archivar.');
  const { area, campus, category } = await inventoryParents(db, tx, draft.areaId, draft.modeloId);
  if (
    asset.get('mantenimientoProgramadoId') &&
    (draft.tipoEstado === 'archived' ||
      (asset.get('modeloId') !== draft.modeloId &&
        category.id !== process.env['MANTENIMIENTO_CATEGORIA_ID']))
  )
    throw new HttpsError(
      'failed-precondition',
      'Cierre o cancele la visita antes de archivar o reclasificar.',
      { code: 'visita-pendiente' },
    );
  const changed = editable.filter((key) => (asset.get(key) ?? null) !== draft[key]);
  if (!changed.length && asset.get('tipoEstado') === draft.tipoEstado) return result;
  const counts = await counterMove(db, tx, 'campus', source.get('campusId'), campus);
  if (asset.get('modeloId') !== draft.modeloId) {
    const oldModel = asset.get('modeloId');
    if (!validDocumentId(oldModel)) inconsistent();
    const old = await tx.get(db.collection('modelos_activos').doc(oldModel));
    counts.push(...(await counterMove(db, tx, 'categorias', old.get('categoriaId'), category)));
  }
  for (const row of counts) tx.update(row.ref, { cantidadActivos: row.count });
  const stamp = { revisionBusquedaActivos: FieldValue.serverTimestamp() };
  tx.update(source.ref, stamp);
  if (source.id !== area.id) tx.update(area.ref, stamp);
  tx.update(asset.ref, { ...draft, versionEstado: version + 1 });
  tx.create(event, {
    areaAnterior: source.id,
    campusAnteriorId: source.get('campusId') ?? null,
    areaAnteriorNombre: source.get('nombre') ?? null,
    campusId: campus.id,
    campusNombre: campus.get('nombre') ?? null,
    areaNombre: area.get('nombre') ?? null,
    areaId: area.id,
    campos: changed,
    huella: hash,
    anterior: asset.get('estado') ?? null,
    nuevo: draft.estado,
    tipoAnterior: asset.get('tipoEstado'),
    tipoNuevo: draft.tipoEstado,
    uid,
    fecha: FieldValue.serverTimestamp(),
    version: version + 1,
  });
  return result;
}
