import { personalList } from './personal-responsivas.js';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import type { DocumentSnapshot, Transaction } from 'firebase-admin/firestore';
import { adminIdentity, authorizeRequest, firestore as db } from './authorization-runtime.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { readLabels } from './inventory-search.js';
import { batchRead, covers, matchesDelivery, type DeliveryScope } from './responsiva-scope.js';

import { documentStates, deliveryDay, type DocumentState } from './responsiva-confirmation.js';

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise los filtros de responsivas.');
}
function denied(): never {
  throw new HttpsError('permission-denied', 'Acceso denegado.');
}
function unavailable(): never {
  throw new HttpsError('not-found', 'La responsiva no está disponible.');
}
function date(value: unknown) {
  if (value === undefined || value === '') return '';
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    invalid();
  return value;
}
function parse(data: unknown) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) invalid();
  const {
    operation,
    id,
    page = 1,
    search = '',
    areaId = '',
    categoriaId = '',
    estado = '',
    desde,
    hasta,
  } = data as Record<string, unknown>;
  if (operation === 'detail') {
    if (Object.keys(data).length !== 2 || typeof id !== 'string' || !/^[0-9a-f]{64}$/u.test(id))
      invalid();
    return { operation, id } as const;
  }
  if (
    operation !== 'list' ||
    Object.keys(data).some(
      (k) =>
        ![
          'operation',
          'page',
          'search',
          'areaId',
          'categoriaId',
          'desde',
          'hasta',
          'estado',
        ].includes(k),
    ) ||
    !['', ...Object.keys(documentStates)].includes(String(estado)) ||
    typeof page !== 'number' ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    typeof search !== 'string' ||
    search.length > 150 ||
    (areaId !== '' && !validDocumentId(areaId)) ||
    (categoriaId !== '' && !validDocumentId(categoriaId))
  )
    invalid();
  const start = date(desde),
    end = date(hasta);
  if (start && end && start > end) invalid();
  return { operation, page, search, areaId, categoriaId, start, end, estado } as const;
}
function normalize(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
function label(doc: DocumentSnapshot | undefined, field: string) {
  const value = doc?.get(field);
  return typeof value === 'string' ? value : '';
}
async function candidates(tx: Transaction, scope: DeliveryScope, id?: string) {
  const records = db.collection('responsivas');
  if (id) {
    const record = await tx.get(records.doc(id));
    if (!record.exists || !covers(scope, record.get('areaId'))) unavailable();
    return [record];
  }
  if (scope === 'all')
    return (await tx.get(records.where('estado', 'in', Object.keys(documentStates)))).docs;
  const documents: DocumentSnapshot[] = [];
  for (let i = 0; i < scope.length; i += 30) {
    const query = records.where('areaId', 'in', scope.slice(i, i + 30));
    documents.push(...(await tx.get(query)).docs);
  }
  return documents;
}
async function rows(tx: Transaction, scope: DeliveryScope, id?: string) {
  const pending = (await candidates(tx, scope, id)).filter(
    (d) =>
      covers(scope, d.get('areaId')) &&
      Object.keys(documentStates).includes(d.get('estado')) &&
      validDocumentId(d.get('activoId')) &&
      validDocumentId(d.get('custodiaId')),
  );
  const assets = db.collection('activos');
  const custodias = await batchRead(
    tx,
    pending.map((d) =>
      assets.doc(d.get('activoId')).collection('custodias').doc(d.get('custodiaId')),
    ),
  );
  const byId = new Map(pending.map((d) => [d.id, d]));
  const open = custodias.filter((c) => {
    const d = byId.get(c.get('responsivaId'));
    return (
      c.exists &&
      d &&
      validDocumentId(c.get('categoriaId')) &&
      matchesDelivery(d, c, c.ref.parent.parent!.id)
    );
  });
  const [goods, models] = await Promise.all([
    batchRead(
      tx,
      open.map((c) => c.ref.parent.parent!),
      ['custodiaId', 'asignado', 'placa', 'nombre', 'numeroSerie'],
    ),
    readLabels(
      db,
      tx,
      'modelos_activos',
      open.map((c) => c.get('modeloId')),
      ['fabricanteId'],
    ),
  ]);
  const brands = await readLabels(
    db,
    tx,
    'fabricantes',
    models.map((m) => m.get('fabricanteId')),
    ['nombre'],
  );
  const brandNames = new Map(brands.map((b) => [b.id, label(b, 'nombre')]));
  const modelBrands = new Map(
    models.map((m) => [m.id, brandNames.get(m.get('fabricanteId')) ?? '']),
  );
  const byAsset = new Map(goods.map((g) => [g.id, g]));
  return open.flatMap((c) => {
    const asset = byAsset.get(c.ref.parent.parent!.id);
    if (!asset?.exists || asset.get('asignado') !== true || asset.get('custodiaId') !== c.id)
      return [];
    const entrega: Date = c.get('fechaEntrega').toDate();
    return [
      {
        id: label(c, 'responsivaId'),
        estado: byId.get(c.get('responsivaId'))!.get('estado') as DocumentState,
        version: byId.get(c.get('responsivaId'))!.get('version') as number,
        folio: label(byId.get(c.get('responsivaId')), 'folio'),
        fecha: deliveryDay(entrega),
        entrega: entrega.toISOString(),
        placa: label(asset, 'placa'),
        activo: label(asset, 'nombre'),
        serie: label(asset, 'numeroSerie'),
        receptor: label(c, 'nombre'),
        areaId: label(c, 'areaEntrega'),
        area: label(c, 'areaNombre'),
        campus: label(c, 'campusCodigo'),
        categoriaId: label(c, 'categoriaId'),
        categoria: label(c, 'categoriaNombre'),
        modelo: label(c, 'modeloNombre'),
        marca: modelBrands.get(c.get('modeloId')) ?? '',
      },
    ];
  });
}
type Row = Awaited<ReturnType<typeof rows>>[number];
function options(items: Row[], key: 'areaId' | 'categoriaId', name: (r: Row) => string) {
  return Array.from(new Map(items.map((r) => [r[key], name(r)])), ([id, nombre]) => ({
    id,
    nombre,
  })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
export const listResponsivas = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation' && Object.keys(request.data).length === 1)
      return authorizeRequest({ ...request, data: {} });
    const identity = adminIdentity(request.auth);
    if (!identity) throw new HttpsError('unauthenticated', 'Se requiere una sesión.');
    if (!identity.authorized) denied();
    if (request.data?.operation === 'listMine') return personalList(identity, request.data);
    const input = parse(request.data);
    return db.runTransaction(
      async (tx) => {
        const profiles = await tx.get(
          db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
        );
        const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
        if (
          !profile ||
          profile['rol'] !== identity.role ||
          !canonicalPermissionFromData(profile, 'responsivas', 'ver')
        )
          denied();
        const scope = profile['rol'] === 'admin' ? 'all' : assignedAreas(profile['areaIds']);
        const items = await rows(tx, scope, input.id);
        if (input.operation === 'detail') {
          if (!items[0]) unavailable();
          const row = items[0];
          if (row.estado !== 'firmada_entregada') return { item: row };
          const evidence = await tx.get(
            db.doc('responsivas/' + row.id + '/eventos/confirmar-inicial'),
          );
          if (!evidence.exists) unavailable();
          return {
            item: {
              ...row,
              confirmacion: {
                fechaEfectiva: evidence.get('fechaEfectiva'),
                operadorNombre: evidence.get('operadorNombre'),
                fechaRegistro: evidence.get('fechaRegistro').toDate().toISOString(),
                observaciones: evidence.get('observaciones'),
              },
            },
          };
        }
        items.sort((a, b) => b.entrega.localeCompare(a.entrega) || a.id.localeCompare(b.id));
        const words = normalize(input.search).split(/\s+/u);
        const filtered = items.filter((r) => {
          if (
            (input.estado && input.estado !== r.estado) ||
            (input.areaId && input.areaId !== r.areaId) ||
            (input.categoriaId && input.categoriaId !== r.categoriaId) ||
            (input.start && r.fecha < input.start) ||
            (input.end && r.fecha > input.end)
          )
            return false;
          const haystack = normalize(
            [
              r.placa,
              r.activo,
              r.receptor,
              r.campus,
              '·',
              r.area,
              r.serie,
              r.modelo,
              r.categoria,
              r.marca,
              r.fecha,
              r.fecha.split('-').reverse().join('/'),
              r.folio || '—',
              documentStates[r.estado] + ' vigente',
            ].join(' '),
          );
          return words.every((w) => haystack.includes(w));
        });
        const page = Math.min(input.page, Math.max(1, Math.ceil(filtered.length / 10)));
        return {
          items: filtered
            .slice((page - 1) * 10, page * 10)
            .map(
              ({ id, fecha, placa, activo, receptor, campus, area, estado, folio, version }) => ({
                id,
                estado,
                version,
                folio,
                fecha,
                placa,
                activo,
                receptor,
                campus,
                area,
              }),
            ),
          page,
          total: filtered.length,
          pendientes: filtered.filter((r) => r.estado === 'pendiente').length,
          porFirmar: filtered.filter((r) => r.estado === 'por_firmar').length,
          firmadas: filtered.filter((r) => r.estado === 'firmada_entregada').length,
          sinAreas: scope !== 'all' && !scope.length,
          areas: options(items, 'areaId', (r) => r.campus + ' · ' + r.area),
          categorias: options(items, 'categoriaId', (r) => r.categoria),
        };
      },
      { readOnly: true },
    );
  },
);
