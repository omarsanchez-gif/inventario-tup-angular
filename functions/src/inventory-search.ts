import { isOpenCustody } from './custody-evidence.js';
import { type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { validDocumentId } from './inventory-scope.js';
import { documentLabels, type DeliveryScope } from './responsiva-scope.js';
import type { ObserveDocuments } from './inventory-page-cache.js';

const maxCachedRows = 8000;
const maxCachedSlices = 128;
const cacheDurationMs = 60_000;

type Row = {
  id: string;
  custodiaId: unknown;
  areaId: string;
  modeloId: string;
  individual: boolean;
  placaClave: string;
  text: string;
};
type Slice = { revision: string; expires: number; rows: Row[] };
const slices = new Map<string, Slice>();
let cachedRows = 0;

function normalized(value: unknown) {
  return typeof value === 'string'
    ? value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
    : '';
}
function compare(a: string, b: string) {
  return Buffer.compare(Buffer.from(a), Buffer.from(b));
}
function evictSlice(key: string) {
  const old = slices.get(key);
  if (old) {
    cachedRows -= old.rows.length;
    slices.delete(key);
  }
}

// Las entregas anteriores al campo responsableNombre conservan el nombre en su movimiento.
export async function currentHolderNames(
  tx: Transaction,
  assets: DocumentSnapshot[],
  observe?: ObserveDocuments,
) {
  const names = new Map<string, string>();
  const missing = [];
  for (const asset of assets) {
    const custodyId = asset.get('custodiaId');
    if (!validDocumentId(custodyId)) continue;
    const name = asset.get('responsableNombre');
    if (typeof name === 'string' && name.trim()) names.set(asset.id, name);
    else missing.push(asset.ref.collection('custodias').doc(custodyId));
  }
  for (let i = 0; i < missing.length; i += 100) {
    const records = await tx.getAll(...missing.slice(i, i + 100), {
      fieldMask: ['nombre', 'vigencia', 'procedencia', 'fechaDevolucion'],
    });
    observe?.(records);
    for (const record of records) {
      const id = record.ref.parent.parent?.id;
      const name = record.get('nombre');
      if (id && typeof name === 'string' && name.trim() && isOpenCustody(record))
        names.set(id, name);
    }
  }
  return names;
}

async function areaRows(
  db: Firestore,
  tx: Transaction,
  area: DocumentSnapshot,
  types: string[],
  includeSearchText: boolean,
) {
  const key = JSON.stringify([area.id, types, includeSearchText]);
  // Las escrituras de bienes actualizan la revisión del área en la misma transacción.
  // Sin esa marca (áreas anteriores al despliegue), se consulta Firestore cada vez.
  const stamp = area.get('revisionBusquedaActivos');
  const revision =
    stamp && area.updateTime ? area.updateTime.seconds + '.' + area.updateTime.nanoseconds : '';
  const hit = slices.get(key);
  if (revision && hit?.revision === revision && hit.expires > Date.now()) return hit.rows;
  const snap = await tx.get(
    db
      .collection('activos')
      .where('areaId', '==', area.id)
      .where('tipoEstado', 'in', types)
      .orderBy('placaClave')
      .select(
        ...(includeSearchText
          ? [
              'placa',
              'placaClave',
              'nombre',
              'estado',
              'modeloId',
              'custodiaId',
              'asignado',
              'responsableNombre',
              'imagen.version',
            ]
          : ['placaClave', 'modeloId']),
      ),
  );
  const activeView = !types.includes('archived');
  const holders =
    activeView && includeSearchText
      ? await currentHolderNames(tx, snap.docs)
      : new Map<string, string>();
  const rows = snap.docs.map((doc) => ({
    id: doc.id,
    areaId: area.id,
    custodiaId: doc.get('custodiaId'),
    modeloId: doc.get('modeloId'),
    individual: !!doc.get('imagen.version'),
    placaClave: doc.get('placaClave') ?? '',
    text: [
      doc.get('placa'),
      doc.get('nombre'),
      doc.get('estado'),
      holders.get(doc.id) ??
        (activeView && (doc.get('asignado') === true || doc.get('custodiaId'))
          ? 'Por identificar'
          : ''),
    ]
      .map(normalized)
      .join(' '),
  }));
  if (revision && rows.length <= maxCachedRows) {
    evictSlice(key);
    while (slices.size >= maxCachedSlices || cachedRows + rows.length > maxCachedRows)
      evictSlice(slices.keys().next().value!);
    slices.set(key, { revision, expires: Date.now() + cacheDurationMs, rows });
    cachedRows += rows.length;
  }
  return rows;
}

export async function readLabels(
  db: Firestore,
  tx: Transaction,
  collection: string,
  ids: unknown[],
  fields: string[],
  observe?: ObserveDocuments,
) {
  const unique = [...new Set(ids.filter(validDocumentId))];
  const batches: Promise<DocumentSnapshot[]>[] = [];
  for (let i = 0; i < unique.length; i += 100)
    batches.push(
      tx.getAll(...unique.slice(i, i + 100).map((id) => db.collection(collection).doc(id)), {
        fieldMask: fields,
      }),
    );
  const docs = (await Promise.all(batches)).flat();
  observe?.(docs);
  return docs.filter((doc) => doc.exists);
}

export async function searchInventory(
  db: Firestore,
  tx: Transaction,
  areas: DocumentSnapshot[],
  types: string[],
  search: string,
  cursor: unknown,
  pageSize: number,
  observe?: ObserveDocuments,
  deliveryScope?: DeliveryScope,
  computerCategory?: string,
) {
  const includeSearchText = !!search.trim();
  const rows = (
    await Promise.all(areas.map((a) => areaRows(db, tx, a, types, includeSearchText)))
  ).flat();
  const [models, campuses] = await Promise.all([
    readLabels(
      db,
      tx,
      'modelos_activos',
      rows.map((r) => r.modeloId),
      computerCategory ? ['nombre', 'imagen.version', 'categoriaId'] : ['nombre', 'imagen.version'],
      observe,
    ),
    readLabels(
      db,
      tx,
      'campus',
      includeSearchText ? areas.map((a) => a.get('campusId')) : [],
      ['codigo'],
      observe,
    ),
  ]);
  const eligibleModels = computerCategory
    ? new Set(models.filter((m) => m.get('categoriaId') === computerCategory).map((m) => m.id))
    : undefined;
  const modelNames = new Map(models.map((m) => [m.id, normalized(m.get('nombre'))]));
  const withPhoto = new Set(models.filter((m) => m.get('imagen.version')).map((m) => m.id));
  const codes = new Map(campuses.map((c) => [c.id, normalized(c.get('codigo'))]));
  const areaNames = new Map(
    areas.map((a) => [
      a.id,
      (codes.get(a.get('campusId')) ?? '') + ' · ' + normalized(a.get('nombre')),
    ]),
  );
  const words = normalized(search).split(/\s+/u);
  const labels =
    deliveryScope &&
    search.trim() &&
    words.some((w) => 'pendiente no requiere por revisar'.includes(w))
      ? await documentLabels(db, tx, rows, deliveryScope, observe)
      : undefined;
  const matches = rows
    .filter((row) => {
      if (eligibleModels && !eligibleModels.has(row.modeloId)) return false;
      if (!includeSearchText) return true;
      const text = [
        row.text,
        normalized(labels?.get(row.id)),
        modelNames.get(row.modeloId) ?? '',
        row.individual || withPhoto.has(row.modeloId) ? 'con imagen' : 'sin imagen',
        areaNames.get(row.areaId),
      ].join(' ');
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => compare(a.placaClave, b.placaClave) || compare(a.id, b.id));
  const after = Array.isArray(cursor)
    ? matches.filter(
        (row) =>
          compare(row.placaClave, cursor[0]) > 0 ||
          (row.placaClave === cursor[0] && compare(row.id, cursor[1]) > 0),
      )
    : matches;
  const page = after.slice(0, pageSize);
  const last = page.at(-1);
  const docs = page.length
    ? await tx.getAll(...page.map((row) => db.collection('activos').doc(row.id)))
    : [];
  return {
    docs: docs.filter(
      (doc) =>
        doc.exists && areaNames.has(doc.get('areaId')) && types.includes(doc.get('tipoEstado')),
    ),
    total: matches.length,
    next: after.length > pageSize && last ? [last.placaClave, last.id] : null,
  };
}
