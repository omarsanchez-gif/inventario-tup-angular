import { createHash } from 'node:crypto';
import { inventoryProjections as projections } from './inventory-projection-cache.js';
import { modelRevision } from './model-page.js';
import { isOpenCustody } from './custody-evidence.js';
import { type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { validDocumentId } from './inventory-scope.js';
import { documentStates } from './responsiva-confirmation.js';
import { documentLabels, type DeliveryScope } from './responsiva-scope.js';
import type { ObserveDocuments } from './inventory-page-cache.js';

import { assignmentCondition, modelOptions, type InventoryFilters } from './inventory-filters.js';

export const inventoryFields = [
  'nombre',
  'placa',
  'areaId',
  'modeloId',
  'imagen',
  'estado',
  'tipoEstado',
  'custodiaId',
  'responsableNombre',
  'asignado',
  'versionEstado',
  'placaClave',
  'nombreClave',
];

type Row = {
  id: string;
  custodiaId: unknown;
  areaId: string;
  modeloId: string;
  individual: boolean;
  estado: string;
  condicion: string;
  placaClave: string;
  text: string;
};
function normalized(value: unknown) {
  return typeof value === 'string'
    ? value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
    : '';
}
const searchableLabels = [...Object.values(documentStates), 'No requiere', 'Por revisar'].map(
  normalized,
);

function compare(a: string, b: string) {
  return Buffer.compare(Buffer.from(a), Buffer.from(b));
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
  scope: string | null,
) {
  // La clave de alcance ya incluye las revisiones del perfil y de las áreas autorizadas.
  const key =
    scope && area.get('revisionBusquedaActivos')
      ? JSON.stringify(['assets', scope, area.id, types, includeSearchText])
      : null;
  return projections.read<Row[]>(key, async () => {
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
                'numeroSerie',
                'areaDestinoId',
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
    const rows = snap.docs.map((doc) => {
      // Una sola decodificación de la proyección por activo.
      const item = doc.data();
      const custody: unknown = item['custodiaId'];
      const holder =
        holders.get(doc.id) ??
        (activeView && (item['asignado'] === true || custody) ? 'Por identificar' : '');
      return {
        id: doc.id,
        areaId: area.id,
        custodiaId: custody,
        modeloId: item['modeloId'],
        condicion: assignmentCondition(item),
        estado: item['estado'] ?? '',
        individual: !!item['imagen']?.version,
        placaClave: item['placaClave'] ?? '',
        text: includeSearchText
          ? [item['placa'], item['numeroSerie'], item['nombre'], item['estado'], holder]
              .map(normalized)
              .join(' ')
          : '',
      };
    });
    return rows;
  });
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
  const docs: DocumentSnapshot[] = [];
  // Campos cortos de referencia. Se conserva el máximo de 800 referencias simultáneas.
  const size = 200;
  for (let i = 0; i < unique.length; i += size) {
    batches.push(
      tx.getAll(...unique.slice(i, i + size).map((id) => db.collection(collection).doc(id)), {
        fieldMask: fields,
      }),
    );
    if (batches.length === 4 || i + size >= unique.length)
      docs.push(...(await Promise.all(batches.splice(0))).flat());
  }
  observe?.(docs);
  return docs.filter((doc) => doc.exists);
}

type ModelLabel = {
  id: string;
  name: string;
  photo: boolean;
  eligible: boolean;
  categoriaId: string;
  fabricanteId: string;
  categoria: string;
  fabricante: string;
};

async function searchModels(
  db: Firestore,
  tx: Transaction,
  rows: Row[],
  category: string | undefined,
  extended: boolean,
  scope: string | null,
  observe?: ObserveDocuments,
) {
  const ids = [...new Set(rows.map((r) => r.modeloId).filter(validDocumentId))].sort();
  let key: string | null = null;
  if (scope && ids.length > 100) {
    const stamp = await tx.get(db.doc(modelRevision));
    observe?.([stamp]);
    if (stamp.updateTime)
      key = createHash('sha256')
        .update(
          JSON.stringify([
            scope,
            category,
            extended,
            stamp.updateTime.seconds,
            stamp.updateTime.nanoseconds,
            ids,
          ]),
        )
        .digest('hex');
  }
  const models = await projections.read<ModelLabel[]>(key, async () => {
    const docs = await readLabels(
      db,
      tx,
      'modelos_activos',
      ids,
      extended
        ? ['nombre', 'imagen.version', 'categoriaId', 'fabricanteId', 'modeloNo']
        : category
          ? ['nombre', 'imagen.version', 'categoriaId']
          : ['nombre', 'imagen.version'],
      key ? undefined : observe,
    );
    return docs.map((m) => ({
      categoriaId: String(m.get('categoriaId') ?? ''),
      fabricanteId: String(m.get('fabricanteId') ?? ''),
      categoria: '',
      fabricante: '',
      id: m.id,
      name: [m.get('nombre'), m.get('modeloNo')].map(normalized).join(' '),
      photo: !!m.get('imagen.version'),
      eligible: !category || m.get('categoriaId') === category,
    }));
  });
  if (!extended) return models;
  // Los editores anteriores no siempre actualizan la revisión colectiva de modelos.
  // Releer ambas etiquetas en la instantánea actual, sin mutar la proyección compartida.
  const labels = async (collection: string, field: 'categoriaId' | 'fabricanteId') => {
    const docs = await readLabels(
      db,
      tx,
      collection,
      models.map((m) => m[field]),
      ['nombre'],
      observe,
    );
    return new Map(docs.map((d) => [d.id, String(d.get('nombre') ?? '')]));
  };
  const [categories, manufacturers] = await Promise.all([
    labels('categorias', 'categoriaId'),
    labels('fabricantes', 'fabricanteId'),
  ]);
  return models.map((m) => {
    const categoria = categories.get(m.categoriaId) ?? '';
    const fabricante = manufacturers.get(m.fabricanteId) ?? '';
    return {
      ...m,
      categoria,
      fabricante,
      name: [m.name, normalized(categoria), normalized(fabricante)].join(' '),
    };
  });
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
  scope: string | null = null,
  filters: InventoryFilters = {},
) {
  const includeSearchText = !!search.trim() || Object.keys(filters).length > 0;
  const slices: Row[][] = [];
  for (let i = 0; i < areas.length; i += 4) {
    slices.push(
      ...(await Promise.all(
        areas.slice(i, i + 4).map((a) => areaRows(db, tx, a, types, includeSearchText, scope)),
      )),
    );
  }
  const rows = slices.flat();
  const [models, campuses] = await Promise.all([
    searchModels(db, tx, rows, computerCategory, includeSearchText, scope, observe),
    readLabels(
      db,
      tx,
      'campus',
      includeSearchText ? areas.map((a) => a.get('campusId')) : [],
      ['codigo', 'nombre'],
      observe,
    ),
  ]);
  const labelsByModel = new Map(models.map((m) => [m.id, m]));
  const codes = new Map(
    campuses.map((c) => [c.id, [c.get('codigo'), c.get('nombre')].map(normalized).join(' ')]),
  );
  const areaNames = new Map(
    areas.map((a) => [
      a.id,
      (codes.get(a.get('campusId')) ?? '') + ' · ' + normalized(a.get('nombre')),
    ]),
  );
  const words = normalized(search).split(/\s+/u);
  const baseText = (row: Row) => {
    const model = labelsByModel.get(row.modeloId);
    return [
      row.text,
      model?.name ?? '',
      row.individual || model?.photo ? 'con imagen' : 'sin imagen',
      areaNames.get(row.areaId),
    ].join(' ');
  };
  // La etiqueta solo puede añadir coincidencias. Verificar la entrega en servidor
  // si una única etiqueta podría aportar todos los términos que faltan.
  const needsLabel = (row: Row) => {
    if (!validDocumentId(row.custodiaId)) return false;
    const text = baseText(row);
    const missing = words.filter((word) => !text.includes(word));
    return (
      missing.length > 0 &&
      searchableLabels.some((label) => missing.every((word) => label.includes(word)))
    );
  };
  const labels =
    deliveryScope &&
    includeSearchText &&
    words.some((word) => searchableLabels.some((label) => label.includes(word)))
      ? await documentLabels(db, tx, rows.filter(needsLabel), deliveryScope, observe)
      : undefined;
  const candidates: Row[] = [];
  let total = 0;
  // Cada consulta de área viene ordenada por placa e ID. Solo su prefijo puede entrar en la página global.
  const after = Array.isArray(cursor) ? cursor : null;
  for (const slice of slices) {
    let retained = 0;
    for (const row of slice) {
      const model = labelsByModel.get(row.modeloId);
      if (computerCategory && !model?.eligible) continue;
      if (
        (filters.categoriaId && model?.categoriaId !== filters.categoriaId) ||
        (filters.fabricanteId && model?.fabricanteId !== filters.fabricanteId) ||
        (filters.estado && row.estado !== filters.estado) ||
        (filters.condicion && row.condicion !== filters.condicion)
      )
        continue;
      if (includeSearchText) {
        const text = baseText(row) + ' ' + normalized(labels?.get(row.id));
        if (!words.every((w) => text.includes(w))) continue;
      }
      total++;
      if (retained > pageSize) continue;
      if (
        after &&
        (compare(row.placaClave, after[0]) < 0 ||
          (row.placaClave === after[0] && compare(row.id, after[1]) <= 0))
      )
        continue;
      candidates.push(row);
      retained++;
    }
  }
  candidates.sort((a, b) => compare(a.placaClave, b.placaClave) || compare(a.id, b.id));
  const page = candidates.slice(0, pageSize);
  const last = page.at(-1);
  const docs = page.length
    ? await tx.getAll(...page.map((row) => db.collection('activos').doc(row.id)), {
        fieldMask: inventoryFields,
      })
    : [];
  return {
    options: filters.includeFilters ? modelOptions(models) : undefined,
    campuses: includeSearchText
      ? new Map(campuses.map((campus) => [campus.id, campus.data()]))
      : undefined,
    docs: docs.filter(
      (doc) =>
        doc.exists && areaNames.has(doc.get('areaId')) && types.includes(doc.get('tipoEstado')),
    ),
    total,
    next: candidates.length > pageSize && last ? [last.placaClave, last.id] : null,
  };
}
