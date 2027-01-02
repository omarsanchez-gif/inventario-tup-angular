import { inventoryProjections } from './inventory-projection-cache.js';
import { dateEvidence } from './custody-evidence.js';
import {
  FieldPath,
  type DocumentData,
  type Firestore,
  type DocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { type AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import {
  assignedAreas,
  inventoryViewTypes,
  normalizeInventoryKey,
  validDocumentId,
} from './inventory-scope.js';

import { documentLabels, type DeliveryScope } from './responsiva-scope.js';
import {
  currentHolderNames,
  readLabels,
  searchInventory,
  inventoryFields,
} from './inventory-search.js';
import { inventoryImageKey } from './inventory-image-key.js';
import {
  inventoryCursorKey,
  InventoryPageCache,
  inventoryPageKey,
  type ObserveDocuments,
} from './inventory-page-cache.js';

import { inventoryFilters, filterKeys, type InventoryOptions } from './inventory-filters.js';
type Page = {
  options?: InventoryOptions;
  areas?: ReturnType<typeof areaOptions>;
  items: Awaited<ReturnType<typeof present>>;
  total: number;
  sinAreas: boolean;
  next: string[] | null;
};
const pages = new InventoryPageCache<Page>();

function recordCache(result: 'hit' | 'miss' | 'bypass', search: string) {
  if (process.env['GCLOUD_PROJECT'] === 'inventario-stg')
    console.info(
      JSON.stringify({ event: 'inventory.pageCache', result, hasSearch: !!search.trim() }),
    );
}

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Consulta de inventario inválida.');
}
function unavailable(): never {
  throw new HttpsError('not-found', 'El activo no está disponible.');
}
function chunks<T>(values: T[], size: number) {
  const groups: T[][] = [];
  for (let i = 0; i < values.length; i += size) groups.push(values.slice(i, i + size));
  return groups;
}

async function names(
  db: Firestore,
  tx: Transaction,
  collection: string,
  ids: string[],
  observe?: ObserveDocuments,
) {
  const unique = [...new Set(ids.filter(validDocumentId))];
  const docs = unique.length
    ? await tx.getAll(...unique.map((id) => db.collection(collection).doc(id)))
    : [];
  observe?.(docs);
  return new Map(docs.map((d) => [d.id, d.data()]));
}

function textValue(value: unknown) {
  return typeof value === 'string' ? value : null;
}

function areaOptions(areas: DocumentSnapshot[], campuses: Awaited<ReturnType<typeof names>>) {
  return areas
    .filter((a) => a.exists)
    .map((a) => ({
      id: a.id,
      nombre: textValue(a.get('nombre')),
      campusId: textValue(a.get('campusId')),
      campus: textValue(campuses.get(a.get('campusId'))?.['codigo']),
    }));
}

async function present(
  db: Firestore,
  tx: Transaction,
  docs: DocumentSnapshot[],
  detail: boolean,
  deliveryScope: DeliveryScope | undefined,
  scope?: DocumentSnapshot[],
  observe?: ObserveDocuments,
  knownCampuses?: Awaited<ReturnType<typeof names>>,
) {
  observe?.(docs);
  const areas = scope
    ? new Map(scope.map((area) => [area.id, area.data()]))
    : await names(
        db,
        tx,
        'areas',
        docs.map((d) => d.get('areaId')),
      );
  const [models, campuses, holders, labels] = await Promise.all([
    names(
      db,
      tx,
      'modelos_activos',
      docs.map((d) => d.get('modeloId')),
      observe,
    ),
    knownCampuses ??
      names(
        db,
        tx,
        'campus',
        docs.map((d) => areas.get(d.get('areaId'))?.['campusId']),
        observe,
      ),
    currentHolderNames(tx, docs, observe),
    documentLabels(
      db,
      tx,
      docs.map((d) => ({ id: d.id, custodiaId: d.get('custodiaId') })),
      deliveryScope,
      observe,
    ),
  ]);
  const computerCategory = process.env['MANTENIMIENTO_CATEGORIA_ID'];
  const categories = detail
    ? await names(db, tx, 'categorias', [
        computerCategory,
        ...[...models.values()].map((m) => m?.['categoriaId']),
      ])
    : new Map<string, DocumentData>();
  const manufacturers = detail
    ? await names(
        db,
        tx,
        'fabricantes',
        [...models.values()].map((m) => m?.['fabricanteId']),
      )
    : new Map<string, DocumentData>();
  return docs.map((doc) => {
    const a = doc.data()!,
      area = areas.get(a['areaId']),
      model = models.get(a['modeloId']);
    const image = model?.['imagen'];
    const tieneImagen = image != null || a['imagen'] != null;
    const value = {
      id: doc.id,
      custodiaId: a['custodiaId'] ?? null,
      ...(labels.has(doc.id) ? { responsiva: labels.get(doc.id) } : {}),
      responsableNombre: holders.get(doc.id) ?? null,
      version: a['versionEstado'] ?? 0,
      tipoEstado: a['tipoEstado'],
      placa: textValue(a['placa']),
      nombre: textValue(a['nombre']),
      estado: textValue(a['estado']),
      asignado: typeof a['asignado'] === 'boolean' ? a['asignado'] : null,
      area: textValue(area?.['nombre']),
      campus: textValue(campuses.get(area?.['campusId'])?.['codigo']),
      modelo: textValue(model?.['nombre']),
      tieneImagen,
      ...(tieneImagen && a['tipoEstado'] !== 'archived'
        ? { imagenClave: inventoryImageKey(doc.id, a, image) }
        : {}),
    };
    if (!detail) return value;
    return {
      ...value,
      elegibleMantenimiento:
        a['tipoEstado'] === 'archived'
          ? false
          : computerCategory &&
              categories.get(computerCategory) &&
              categories.get(model?.['categoriaId'])
            ? model?.['categoriaId'] === computerCategory
            : null,
      categoria: textValue(categories.get(model?.['categoriaId'])?.['nombre']),
      fabricante: textValue(manufacturers.get(model?.['fabricanteId'])?.['nombre']),
      numeroSerie: textValue(a['numeroSerie']),
      notas: textValue(a['notas']),
      precioCompra: typeof a['precioCompra'] === 'number' ? a['precioCompra'] : null,
      fechaCompra: textValue(a['fechaCompra']),
      fechaVerificacion: textValue(a['fechaVerificacion']),
    };
  });
}

export async function consultInventory(
  db: Firestore,
  identity: AdminIdentity | null,
  raw: unknown,
  session?: number,
) {
  if (!identity) throw new HttpsError('unauthenticated', 'Se requiere una sesión.');
  if (!identity.authorized) throw new HttpsError('permission-denied', 'Acceso denegado.');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid();
  const request = raw as Record<string, unknown>;
  const { operation, view, areaId, search = '', field = 'todos', cursor, id } = request;
  const includeAreas = request['includeAreas'];
  if (
    includeAreas !== undefined &&
    (includeAreas !== true || areaId !== undefined || operation !== 'list')
  )
    invalid();
  const soloMantenimiento = request['soloMantenimiento'];
  if (
    soloMantenimiento !== undefined &&
    (soloMantenimiento !== true || operation !== 'list' || view !== 'activo' || field !== 'todos')
  )
    invalid();
  const pageSize = request['pageSize'] ?? 25;
  if (pageSize !== 10 && pageSize !== 25) invalid();
  const filters = inventoryFilters(request, invalid);
  const filtering = Object.keys(filters).length > 0;
  if (filtering && (field !== 'todos' || operation !== 'list')) invalid();
  const allowed =
    operation === 'areas'
      ? ['operation']
      : operation === 'detail'
        ? ['operation', 'view', 'id']
        : [
            'operation',
            'view',
            'areaId',
            'search',
            'field',
            'cursor',
            'pageSize',
            'soloMantenimiento',
            'includeAreas',
            ...filterKeys,
          ];
  if (Object.keys(request).some((key) => !allowed.includes(key))) invalid();
  if (operation !== 'areas' && view !== 'activo' && view !== 'historico') invalid();
  if (operation !== 'areas' && operation !== 'list' && operation !== 'detail') invalid();
  if (operation === 'detail' && !validDocumentId(id)) invalid();
  if (
    (areaId !== undefined && !validDocumentId(areaId)) ||
    typeof search !== 'string' ||
    search.length > 150 ||
    (field !== 'nombre' && field !== 'placa' && field !== 'todos')
  )
    invalid();
  if (
    cursor !== undefined &&
    (!Array.isArray(cursor) ||
      cursor.length !== 3 ||
      typeof cursor[2] !== 'string' ||
      !/^[0-9a-f]{64}$/u.test(cursor[2]) ||
      typeof cursor[0] !== 'string' ||
      cursor[0].length > 1500 ||
      !validDocumentId(cursor[1]))
  )
    invalid();
  return db.runTransaction(
    async (tx) => {
      const profiles = await tx.get(
        db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
      );
      const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
      if (
        !profile ||
        !canonicalPermissionFromData(profile, 'activos', 'ver') ||
        profile?.['rol'] !== identity.role
      )
        throw new HttpsError('permission-denied', 'Acceso denegado.');
      const global = profile['rol'] === 'admin';
      const ids = assignedAreas(profile['areaIds']);
      const deliveryScope =
        view === 'activo' && canonicalPermissionFromData(profile, 'responsivas', 'ver')
          ? global
            ? 'all'
            : ids
          : undefined;
      const collection = db.collection('activos');
      if (operation === 'areas') {
        const areas = global
          ? (await tx.get(db.collection('areas').select('nombre', 'campusId'))).docs
          : ids.length
            ? await tx.getAll(...ids.map((key) => db.collection('areas').doc(key)))
            : [];
        return {
          areas: areaOptions(
            areas,
            await names(
              db,
              tx,
              'campus',
              areas.map((a) => a.get('campusId')),
            ),
          ),
        };
      }
      const types = inventoryViewTypes(view === 'historico' ? 'historico' : 'activo');
      if (operation === 'detail' && validDocumentId(id)) {
        const query = await tx.get(collection.where(FieldPath.documentId(), '==', id).limit(1));
        const doc = query.docs[0];
        if (
          !doc ||
          !validDocumentId(doc.get('areaId')) ||
          !types.includes(doc.get('tipoEstado')) ||
          (!global && !ids.includes(doc.get('areaId')))
        )
          unavailable();
        const area = await tx.get(db.collection('areas').doc(doc.get('areaId')));
        if (!area.exists) unavailable();
        const history = await tx.get(doc.ref.collection('custodias'));
        return {
          item: {
            ...(await present(db, tx, [doc], true, deliveryScope, [area]))[0],
            historial: history.docs
              .map((record) => ({
                id: record.id,
                procedencia: record.get('procedencia') === 'historica' ? 'historica' : 'tup',
                tipoDestino: record.get('tipoDestino') === 'area' ? 'area' : 'persona',
                anterior: record.get('anterior') ?? null,
                salida:
                  record.get('vigencia') === 'transferida'
                    ? 'transferida'
                    : record.get('vigencia') === 'devuelta' || record.get('fechaDevolucion')
                      ? 'devuelta'
                      : record.id === doc.get('custodiaId')
                        ? 'vigente'
                        : 'revision',
                nombre: record.get('nombre'),
                entrega: dateEvidence(record, 'fechaEntrega'),
                incorporacion: dateEvidence(record, 'fechaIncorporacion'),
                devolucion: dateEvidence(record, 'fechaDevolucion'),
                operadorEntrega: record.get('operadorEntrega') ?? null,
                operadorDevolucion: record.get('operadorDevolucion') ?? null,
              }))
              .sort(
                (a, b) =>
                  (b.entrega ?? '').localeCompare(a.entrega ?? '') || a.id.localeCompare(b.id),
              ),
          },
        };
      }
      const fields = ['nombre', 'campusId', 'revisionBusquedaActivos'];
      const authorizedAreas =
        global && areaId === undefined
          ? (await tx.get(db.collection('areas').select(...fields))).docs
          : await readLabels(
              db,
              tx,
              'areas',
              typeof areaId === 'string' ? (global || ids.includes(areaId) ? [areaId] : []) : ids,
              fields,
            );
      const areas = filters.campusId
        ? authorizedAreas.filter((a) => a.get('campusId') === filters.campusId)
        : authorizedAreas;
      const computerCategory = soloMantenimiento
        ? process.env['MANTENIMIENTO_CATEGORIA_ID']
        : undefined;
      if (
        soloMantenimiento &&
        (!validDocumentId(computerCategory) ||
          !(await tx.get(db.collection('categorias').doc(computerCategory))).exists)
      ) {
        throw new HttpsError(
          'failed-precondition',
          'Revisar la categoría configurada para mantenimiento.',
        );
      }
      // El cursor solo posiciona una consulta autorizada. La cobertura se vuelve a leer en cada página.
      // Solicitar las opciones no cambia el conjunto ni debe invalidar cursores anteriores.
      const criteria = filterKeys
        .filter((k) => k !== 'includeFilters' && filters[k] !== undefined)
        .map((k) => [k, filters[k]]);
      const binding = (position: string[]) =>
        inventoryCursorKey(profiles.docs[0]!, global ? [] : ids, [
          identity.uid,
          identity.role,
          view,
          areaId,
          field,
          search,
          pageSize,
          computerCategory,
          ...(criteria.length ? [criteria] : []),
          position,
        ]);
      if (Array.isArray(cursor) && cursor[2] !== binding(cursor.slice(0, 2)))
        throw new HttpsError(
          'failed-precondition',
          'La consulta cambió. Regrese a la primera página.',
        );
      const cacheKey =
        view === 'activo' && areas.every((a) => a.get('revisionBusquedaActivos'))
          ? inventoryPageKey(profiles.docs[0]!, authorizedAreas, [
              identity.uid,
              identity.role,
              view,
              areaId,
              field,
              search,
              cursor,
              pageSize,
              computerCategory,
              session,
              includeAreas,
              filters,
            ])
          : null;
      if (cacheKey) {
        const hit = await pages.read(cacheKey, db, tx);
        if (hit) {
          recordCache('hit', search);
          return hit;
        }
      }
      const { observe, save } = pages.collect(cacheKey);
      const finish = async (
        docs: DocumentSnapshot[],
        total: number,
        next: string[] | null,
        resolvedCampuses?: Awaited<ReturnType<typeof names>>,
        options?: InventoryOptions,
      ) => {
        const seal = next && binding(next);
        const campuses =
          (includeAreas && filters.campusId ? undefined : resolvedCampuses) ??
          (includeAreas
            ? await names(
                db,
                tx,
                'campus',
                authorizedAreas.map((a) => a.get('campusId')),
                observe,
              )
            : undefined);
        const page = {
          items: await present(db, tx, docs, false, deliveryScope, areas, observe, campuses),
          total,
          next: next && seal ? [...next, seal] : null,
          ...(options ? { options } : {}),
          ...(includeAreas && campuses ? { areas: areaOptions(authorizedAreas, campuses) } : {}),
          sinAreas: !global && ids.length === 0,
        };
        if (view === 'activo') recordCache(save(page) ? 'miss' : 'bypass', search);
        return page;
      };
      if (field === 'todos' && (search.trim() || soloMantenimiento || filtering)) {
        const found = await searchInventory(
          db,
          tx,
          areas,
          types,
          search,
          cursor,
          pageSize,
          observe,
          deliveryScope,
          computerCategory,
          // El alcance incluye los IDs y las revisiones de las áreas efectivamente seleccionadas.
          // Con una sola área, «Todas» y esa misma área comparten proyección, nunca página.
          inventoryPageKey(profiles.docs[0]!, areas, [
            identity.uid,
            identity.role,
            session,
            view,
            computerCategory,
          ]),
          filters,
        );
        return finish(found.docs, found.total, found.next, found.campuses, found.options);
      }
      const groups = chunks(
        areas.map((area) => area.id),
        30,
      );
      const key = field === 'nombre' ? 'nombreClave' : 'placaClave';
      const prefix = normalizeInventoryKey(search);
      const totalsKey =
        view === 'activo' && areas.every((a) => a.get('revisionBusquedaActivos'))
          ? inventoryPageKey(profiles.docs[0]!, areas, [
              identity.uid,
              identity.role,
              session,
              view,
              areaId,
              field,
              prefix,
              pageSize,
            ])
          : null;
      const batches = await Promise.all(
        types.flatMap((type) =>
          groups.map(async (group) => {
            let base = collection.where('tipoEstado', '==', type).where('areaId', 'in', group);
            if (prefix)
              base = base
                .where(key, '>=', prefix)
                .where(key, '<=', prefix + String.fromCodePoint(0x10ffff));
            const ordered = base.orderBy(key).orderBy(FieldPath.documentId());
            const page = Array.isArray(cursor) ? ordered.startAfter(cursor[0], cursor[1]) : ordered;
            const [records, total] = await Promise.all([
              tx.get(page.limit(pageSize + 1).select(...inventoryFields)),
              inventoryProjections.read(
                totalsKey ? JSON.stringify(['count', totalsKey, type, group]) : null,
                async () => (await tx.get(ordered.count())).data().count,
              ),
            ]);
            return { docs: records.docs, total };
          }),
        ),
      );
      const orderedDocs = batches
        .flatMap((b) => b.docs)
        .sort(
          (a, b) =>
            Buffer.compare(Buffer.from(a.get(key)), Buffer.from(b.get(key))) ||
            Buffer.compare(Buffer.from(a.id), Buffer.from(b.id)),
        );
      const results = orderedDocs.slice(0, pageSize);
      const last = results.at(-1);
      return finish(
        results,
        batches.reduce((n, b) => n + b.total, 0),
        orderedDocs.length > pageSize && last ? [last.get(key), last.id] : null,
      );
    },
    { readOnly: true },
  );
}
