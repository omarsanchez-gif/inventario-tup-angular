import { createHash } from 'node:crypto';
import { searchModelPage } from './model-search.js';
import { modelWindow, modelRevision } from './model-page.js';
import { FieldPath, FieldValue, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import type { AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, normalizeInventoryKey, validDocumentId } from './inventory-scope.js';

import { nextPlate, seriesPath } from './inventory-series.js';

import { statusTypes } from './inventory-statuses.js';
const fields = [
  'placa',
  'solicitudId',
  'nombre',
  'areaId',
  'modeloId',
  'estado',
  'notas',
  'numeroSerie',
  'precioCompra',
  'fechaCompra',
  'fechaVerificacion',
];

function invalid(message: string): never {
  throw new HttpsError('invalid-argument', message);
}
function denied(): never {
  throw new HttpsError('permission-denied', 'No tiene permiso para esta alta.');
}
function unavailable(): never {
  throw new HttpsError(
    'failed-precondition',
    'Actualice las opciones. El área, el modelo o su catálogo ya no están disponibles.',
  );
}
function record(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid('Solicitud de alta inválida.');
  return raw as Record<string, unknown>;
}
function visibleText(value: unknown, label: string, max: number, optional = false): string | null {
  if (optional && (value == null || (typeof value === 'string' && !value.trim()))) return null;
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    !value.replace(/[\p{Cf}\p{Z}\s]/gu, '') ||
    value.trim().length > max
  )
    invalid('Revise el campo ' + label + '.');
  return value.trim();
}
function dateValue(value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) invalid('Fecha inválida.');
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    invalid('Fecha inválida.');
  return value;
}

export function parseDraft(data: Record<string, unknown>) {
  const nombre = visibleText(data['nombre'], 'nombre', 150)!;
  const areaId = data['areaId'],
    modeloId = data['modeloId'],
    estado = data['estado'];
  if (!validDocumentId(areaId) || !validDocumentId(modeloId))
    invalid('Seleccione un área y un modelo.');
  if (typeof estado !== 'string' || !statusTypes.has(estado))
    invalid('Seleccione una etiqueta de estado.');
  const precioCompra = data['precioCompra'] ?? null;
  if (
    precioCompra !== null &&
    (typeof precioCompra !== 'number' || !Number.isFinite(precioCompra) || precioCompra < 0)
  )
    invalid('Precio de compra inválido.');
  return {
    nombre,
    nombreClave: normalizeInventoryKey(nombre),
    areaId,
    modeloId,
    estado,
    tipoEstado: statusTypes.get(estado)!,
    notas: visibleText(data['notas'], 'notas', 1000, true),
    numeroSerie: visibleText(data['numeroSerie'], 'número de serie', 150, true),
    precioCompra,
    fechaCompra: dateValue(data['fechaCompra']),
    fechaVerificacion: dateValue(data['fechaVerificacion']),
  };
}

function requireIdentity(identity: AdminIdentity | null) {
  if (!identity) throw new HttpsError('unauthenticated', 'Inicie sesión.');
  if (!identity.authorized) denied();
  return identity;
}
async function scope(db: Firestore, tx: Transaction, identity: AdminIdentity) {
  const profiles = await tx.get(
    db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
  );
  const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
  if (
    !profile ||
    profile['rol'] !== identity.role ||
    !canonicalPermissionFromData(profile, 'activos', 'crear')
  )
    denied();
  return profile['rol'] === 'admin' ? null : assignedAreas(profile['areaIds']);
}

export async function inventoryModels(
  db: Firestore,
  tx: Transaction,
  ids: string[] | null,
  context: unknown[],
  raw: unknown,
  selected?: unknown,
) {
  const revision = (await tx.get(db.doc(modelRevision))).get('version') ?? 0;
  const window = modelWindow(raw, [context, ids, revision]);
  const models = db.collection('modelos_activos');
  let query = models.orderBy('nombre').orderBy(FieldPath.documentId());
  if (window.after) query = query.startAfter(...window.after);
  const matches = window.term ? await searchModelPage(db, tx, 'selector', window, revision) : null;
  const fields = ['nombre', 'activo', 'categoriaId', 'fabricanteId', 'modeloNo'];
  const docs = matches
    ? matches.ids.length
      ? await tx.getAll(...matches.ids.map((id) => models.doc(id)), { fieldMask: fields })
      : []
    : (await tx.get(query.limit(window.limit).select(...fields))).docs;
  const current = validDocumentId(selected)
    ? (docs.find((d) => d.id === selected) ?? (await tx.get(models.doc(selected))))
    : undefined;
  const refs = new Map<string, FirebaseFirestore.DocumentReference>();
  for (const doc of current ? [...docs, current] : docs) {
    for (const [collection, id] of [
      ['categorias', doc.get('categoriaId')],
      ['fabricantes', doc.get('fabricanteId')],
    ]) {
      if (validDocumentId(id)) refs.set(collection + '/' + id, db.collection(collection).doc(id));
    }
  }
  const parents = new Map(
    (refs.size ? await tx.getAll(...refs.values(), { fieldMask: ['nombre', 'activo'] }) : []).map(
      (d) => [d.ref.path, d],
    ),
  );
  function option(doc: FirebaseFirestore.DocumentSnapshot) {
    const maker = parents.get('fabricantes/' + doc.get('fabricanteId'));
    const category = parents.get('categorias/' + doc.get('categoriaId'));
    if (
      doc.get('activo') !== true ||
      maker?.get('activo') !== true ||
      category?.get('activo') !== true
    )
      return null;
    return {
      id: doc.id,
      nombre: doc.get('nombre') as string,
      modeloNo: doc.get('modeloNo') ?? null,
      fabricante: maker.get('nombre') as string,
    };
  }
  const page = window.page(
    docs,
    (d) => [d.get('nombre'), d.id],
    (d) => option(d) !== null,
  );
  const modelos = page.items.map((d) => option(d)!);
  const saved = current?.exists ? option(current) : null;
  if (saved && !modelos.some((m) => m.id === saved.id)) modelos.unshift(saved);
  return {
    modelos,
    next: matches ? matches.next : page.next,
    modelMatches: matches?.matchTotal ?? null,
    modeloAnterior: current?.exists && !saved ? (current.get('nombre') ?? null) : null,
  };
}

export async function inventoryOptions(
  db: Firestore,
  tx: Transaction,
  ids: string[] | null,
  context: unknown[],
  raw: unknown = {},
  selected?: unknown,
) {
  if (ids?.length === 0) return { areas: [], modelos: [], estados: [...statusTypes.keys()] };
  const areas =
    ids === null
      ? (
          await tx.get(
            db
              .collection('areas')
              .where('activo', '==', true)
              .select('campusId', 'nombre', 'activo'),
          )
        ).docs
      : await tx.getAll(...ids.map((id) => db.collection('areas').doc(id)));
  const campuses = await tx.get(
    db.collection('campus').where('activo', '==', true).select('codigo'),
  );
  const campusNames = new Map(campuses.docs.map((d) => [d.id, d.get('codigo') as string]));
  const options = areas
    .filter((a) => a.get('activo') === true && campusNames.has(a.get('campusId')))
    .map((a) => ({
      id: a.id,
      nombre: a.get('nombre') as string,
      campus: campusNames.get(a.get('campusId'))!,
    }));
  return {
    areas: options.sort((a, b) =>
      (a.campus + ' ' + a.nombre).localeCompare(b.campus + ' ' + b.nombre, 'es'),
    ),
    ...(options.length
      ? await inventoryModels(db, tx, ids, context, raw, selected)
      : { modelos: [], next: null }),
    estados: [...statusTypes.keys()],
  };
}

export async function createCatalogs(db: Firestore, identity: AdminIdentity | null, raw: unknown) {
  const caller = requireIdentity(identity);
  record(raw);
  return db.runTransaction(
    async (tx) => {
      const ids = await scope(db, tx, caller);
      const placaAutomatica = (await tx.get(db.doc(seriesPath))).exists;
      return {
        ...(await inventoryOptions(db, tx, ids, ['create', caller.uid, caller.role], raw)),
        placaAutomatica,
      };
    },
    { readOnly: true },
  );
}

export async function inventoryParents(
  db: Firestore,
  tx: Transaction,
  areaId: string,
  modeloId: string,
) {
  const [area, model] = await tx.getAll(
    db.collection('areas').doc(areaId),
    db.collection('modelos_activos').doc(modeloId),
  );
  if (
    !area ||
    !model ||
    area.get('activo') !== true ||
    model.get('activo') !== true ||
    !validDocumentId(area.get('campusId')) ||
    !validDocumentId(model.get('categoriaId')) ||
    !validDocumentId(model.get('fabricanteId'))
  )
    unavailable();
  const [campus, category, maker] = await tx.getAll(
    db.collection('campus').doc(area.get('campusId')),
    db.collection('categorias').doc(model.get('categoriaId')),
    db.collection('fabricantes').doc(model.get('fabricanteId')),
  );
  if (
    !campus ||
    !category ||
    !maker ||
    [campus, category, maker].some((d) => d.get('activo') !== true)
  )
    unavailable();
  return { area, campus, category };
}

export async function createAsset(db: Firestore, identity: AdminIdentity | null, raw: unknown) {
  const caller = requireIdentity(identity);
  const assets = db.collection('activos');
  const manualAsset = assets.doc();
  return db.runTransaction(async (tx) => {
    const ids = await scope(db, tx, caller);
    const data = record(raw);
    if (Object.keys(data).some((key) => !fields.includes(key))) invalid('Campos no admitidos.');
    const draft = parseDraft(data);
    if (ids !== null && !ids.includes(draft.areaId)) denied();
    const series = await tx.get(db.doc(seriesPath));
    let asset = manualAsset;
    let placa: string;
    let requestHash: string | null = null;
    const view = draft.tipoEstado === 'archived' ? 'historico' : 'activo';
    if (series.exists) {
      const key = data['solicitudId'];
      if (
        data['placa'] != null ||
        typeof key !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(key)
      )
        throw new HttpsError('failed-precondition', 'Vuelva a abrir el alta con placa automática.');
      asset = assets.doc(
        createHash('sha256')
          .update(JSON.stringify([caller.uid, key.toLowerCase()]))
          .digest('hex'),
      );
      requestHash = createHash('sha256').update(JSON.stringify(draft)).digest('hex');
      const prior = await tx.get(asset);
      if (prior.exists) {
        if (
          prior.get('solicitudAltaHash') !== requestHash ||
          prior.get('creadoPor') !== caller.uid ||
          prior.get('areaId') !== draft.areaId
        )
          invalid('La solicitud de alta ya fue utilizada.');
        return { id: asset.id, view };
      }
      try {
        placa = nextPlate(series.get('ultimaPlaca'));
      } catch {
        throw new HttpsError('failed-precondition', 'La serie de placas requiere revisión.');
      }
    } else {
      placa = visibleText(data['placa'], 'placa', 120)!;
      if (/[\p{Cf}\p{Cc}]/u.test(placa)) invalid('Revise el campo placa.');
    }
    const placaClave = normalizeInventoryKey(placa);
    const { area, campus, category } = await inventoryParents(db, tx, draft.areaId, draft.modeloId);
    const plate = db
      .collection('activos_placas')
      .doc(createHash('sha256').update(placaClave).digest('hex'));
    const review = db.doc('revision_inventario/activos');
    const [lock, existing, control, held] = await Promise.all([
      tx.get(plate),
      tx.get(assets.where('placaClave', '==', placaClave).limit(1)),
      tx.get(review),
      tx.get(review.collection('reservas').doc(plate.id)),
    ]);
    if (control.exists && control.get('estado') !== 'verificado')
      throw new HttpsError('failed-precondition', 'El alta está temporalmente suspendida.');
    if (lock.exists || !existing.empty || held.exists)
      throw new HttpsError('already-exists', 'La placa ya está registrada.');
    for (const parent of [campus, category]) {
      const count = parent.get('cantidadActivos');
      if (!Number.isSafeInteger(count) || count < 0 || count >= Number.MAX_SAFE_INTEGER)
        throw new HttpsError('failed-precondition', 'El contador de inventario requiere revisión.');
    }
    if (series.exists) tx.update(series.ref, { ultimaPlaca: placa });
    tx.update(area.ref, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
    tx.create(plate, { activoId: asset.id, placaClave });
    tx.create(asset, {
      ...draft,
      placa,
      placaClave,
      ...(requestHash ? { solicitudAltaHash: requestHash } : {}),
      asignado: false,
      creadoPor: caller.uid,
      fechaCreacion: FieldValue.serverTimestamp(),
    });
    for (const parent of [campus, category])
      tx.update(parent.ref, { cantidadActivos: FieldValue.increment(1) });
    return { id: asset.id, view };
  });
}
