// CA-08, CA-19, CA-20 and CA-21. Run once per empty local Firestore emulator.
// No default credentials, source files, remote endpoints or import adapters are needed.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const scenario = process.argv[2];
const expanded = /^[1-5][EC]$/.test(scenario);
const projectId = 'demo-inventario-tup';
assert.ok(expanded || ['A', 'B'].includes(scenario));
assert.equal(process.env.GCLOUD_PROJECT, projectId);
assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^(127\.0\.0\.1|localhost):8085$/);
process.env.FUNCTIONS_EMULATOR = 'true';
const app = initializeApp({ projectId });
const db = getFirestore(app);
const { listAssetModels } = await import('../functions/lib/admin-asset-models.js');
const { createAdminAssetModelsRepository } =
  await import('../functions/lib/firestore-asset-models.repository.js');
const { createCatalogs, createAsset } = await import('../functions/lib/inventory-create.js');
const { updateInventoryAssetStatus } =
  await import('../functions/lib/inventory-status.callable.js');
const { manageInventoryCustody } = await import('../functions/lib/inventory-custody.callable.js');
const { consultInventory } = await import('../functions/lib/inventory-query.js');

const measures = expanded ? await import('./scale-3-7.mjs') : null;
const [models, assets, largest] = expanded
  ? measures.scaleSize(scenario)
  : scenario === 'A'
    ? [1500, 10000, 2000]
    : [2000, 15000, 12000];
const distribution = [largest, ...Array(4).fill((assets - largest) / 4)];
const areas = distribution.map((_, i) => 'zone-' + i);
const admin = { uid: 'qa-admin', role: 'admin', authorized: true };
const limited = { uid: 'qa-scoped', role: 'usuario', authorized: true };
const record = (step, info) => console.log('SCALE', JSON.stringify({ scenario, step, ...info }));
const call = (handler, identity, data) =>
  handler.run({ auth: { uid: identity.uid, token: identity }, data });
const fmt = (i) => String(i).padStart(5, '0');
const modelId = (i) => 'model-' + fmt(i);
const rows = [];
const assignedName = 'Custodio de prueba';
const mb = (n) => Number((n / 1048576).toFixed(1));
const round = (n) => Number(n.toFixed(1));
const elapsed = (start) => round(performance.now() - start);
const ts = new Date('2026-10-10T00:00:00Z');
const modelCategory = (i) => 'cat-' + (i % 2);
const counts = { campus: [0, 0], categorias: [0, 0] };
const holder = 'qa-person';
const operator = db.doc('usuarios/' + limited.uid);
const detail = (id, identity = admin) =>
  consultInventory(db, identity, { operation: 'detail', id, view: 'activo' });
const list = (data, identity = admin, client = db) =>
  consultInventory(client, identity, { operation: 'list', view: 'activo', pageSize: 25, ...data });

async function setup() {
  assert.equal((await db.listCollections()).length, 0, 'Use an empty demo emulator');
  let batch = db.batch(),
    writes = 0;
  const put = (path, data) => {
    batch.create(db.doc(path), data);
    writes++;
  };
  const flush = async () => {
    if (writes) {
      await batch.commit();
      batch = db.batch();
      writes = 0;
    }
  };
  if (expanded) put('control_catalogos/modelos', { version: 1 });
  put('usuarios/' + admin.uid, {
    uid: admin.uid,
    rol: 'admin',
    activo: true,
    nombre: 'Sistemas QA',
  });
  put(operator.path, {
    uid: limited.uid,
    rol: 'usuario',
    activo: true,
    nombre: 'Operador QA',
    areaIds: [areas[0]],
    permisos: { activos: ['ver', 'asignar', 'crear', 'editar'] },
  });
  put('usuarios/' + holder, {
    nombre: assignedName,
    activo: true,
    rol: 'usuario',
    areaIds: [],
    conHistorialCustodia: true,
  });
  put('fabricantes/maker', { activo: true, nombre: 'Fabricante QA' });
  for (const [i, a] of areas.entries())
    put('areas/' + a, {
      activo: true,
      nombre: 'Zona ' + i,
      campusId: 'site-' + (i % 2),
      revisionBusquedaActivos: ts,
    });
  for (let i = 0; i < models; i++) {
    const nombre = 'Serie ' + fmt(Math.floor(i / 2));
    put('modelos_activos/' + modelId(i), {
      nombre,
      nombreNormalizado: nombre.toLowerCase(),
      modeloNo: 'N' + fmt(i),
      modeloNoNormalizado: 'n' + fmt(i),
      fabricanteId: 'maker',
      categoriaId: modelCategory(i),
      activo: true,
      notas: null,
      imagen: null,
      fechaCreacion: ts,
      fechaActualizacion: ts,
    });
    if (writes >= 350) await flush();
  }
  // Reserve the last record for an actual create and edit through the application.
  let i = 0;
  for (const [zone, size] of distribution.entries()) {
    for (let k = 0; k < size; k++) {
      if (zone === 1 && k === size - 1) continue;
      const id = 'asset-' + fmt(i),
        placa = 'Q' + fmt(i);
      const archived = i % 10 === 0,
        assigned = i % 10 >= 1 && i % 10 <= 3;
      const marker = i % 997 === 0;
      const nombre = (marker ? 'Fáro ' : 'Equipo ') + fmt(i);
      const mi = i % models;
      const data = {
        placa,
        placaClave: placa.toLowerCase(),
        nombre,
        nombreClave: nombre.toLowerCase(),
        areaId: areas[zone],
        modeloId: modelId(mi),
        estado: archived ? 'Archivado' : 'Utilizable',
        tipoEstado: archived ? 'archived' : 'deployable',
        asignado: assigned,
        versionEstado: assigned ? 1 : 0,
      };
      if (assigned) {
        data.custodiaId = 'link-' + fmt(i);
        data.responsableNombre = assignedName;
        put('activos/' + id + '/custodias/' + data.custodiaId, {
          usuarioId: holder,
          nombre: assignedName,
          fechaEntrega: ts,
          areaEntrega: data.areaId,
          procedencia: 'tup',
          vigencia: 'vigente',
          tipoDestino: 'persona',
          requiereResponsiva: false,
        });
      }
      put('activos/' + id, data);
      counts.campus[zone % 2]++;
      counts.categorias[mi % 2]++;
      rows.push({ id, zone, archived, assigned, marker, placa });
      i++;
      if (writes >= 350) await flush();
    }
  }
  assert.equal(i, assets - 1);
  for (const k of [0, 1]) {
    put('campus/site-' + k, {
      codigo: 'S' + k,
      activo: true,
      nombre: 'Sede ' + k,
      cantidadActivos: counts.campus[k],
    });
    put('categorias/cat-' + k, {
      activo: true,
      nombre: 'Familia ' + k,
      requiereResponsiva: false,
      cantidadActivos: counts.categorias[k],
    });
  }
  await flush();
}

async function checkCounts() {
  for (const [kind, prefix] of [
    ['campus', 'site-'],
    ['categorias', 'cat-'],
  ]) {
    for (const k of [0, 1])
      assert.equal(
        (await db.doc(kind + '/' + prefix + k).get()).get('cantidadActivos'),
        counts[kind][k],
      );
    assert.equal(counts[kind][0] + counts[kind][1], rows.length);
  }
}

async function walk(name, expected, size, getPage) {
  const durations = [],
    seen = new Set();
  const start = performance.now();
  let next,
    bytes = 0;
  do {
    const t = performance.now();
    const result = await getPage(next);
    durations.push(performance.now() - t);
    bytes = Math.max(bytes, Buffer.byteLength(JSON.stringify(result)));
    if (name !== 'models') assert.equal(result.total, expected.length);
    assert.equal(result.items.length, Math.min(size, expected.length - seen.size));
    for (const item of result.items) {
      const id = item.documentId ?? item.id;
      assert.equal(id, expected[seen.size], name + ' position ' + seen.size);
      assert.ok(!seen.has(id));
      seen.add(id);
    }
    next = result.next;
    assert.equal(Boolean(next), seen.size < expected.length);
    if (durations.length % 100 === 0)
      record(name + '-progress', { pages: durations.length, items: seen.size });
  } while (next);
  assert.equal(seen.size, expected.length);
  const first = durations[0];
  durations.sort((a, b) => a - b);
  record(name, {
    items: seen.size,
    pages: durations.length,
    ms: elapsed(start),
    first: round(first),
    p50: round(durations[Math.floor(durations.length / 2)]),
    p95: round(durations[Math.ceil(durations.length * 0.95) - 1]),
    bytes,
  });
}

async function find(target, get) {
  let cursor = null;
  for (let step = 1; step <= Math.ceil(models / 10); step++) {
    const page = await get({ query: 'N' + fmt(target), cursor });
    if (page.modelos.some((m) => m.id === modelId(target))) return step;
    assert.ok(page.next, 'Missing selectable model ' + target);
    cursor = page.next;
  }
  assert.fail('Selector did not finish');
}
async function selectAndSave() {
  const start = performance.now();
  const createSteps = await find(models - 1, (page) => createCatalogs(db, admin, page));
  const placa = 'Q' + fmt(assets - 1);
  const { id } = await createAsset(db, admin, {
    placa,
    nombre: 'Control de custodia',
    areaId: areas[0],
    estado: 'Utilizable',
    modeloId: modelId(models - 1),
  });
  rows.push({ id, zone: 0, assigned: false, archived: false, marker: false, placa });
  counts.campus[0]++;
  counts.categorias[1]++;
  await checkCounts();
  const edit = (page) =>
    call(updateInventoryAssetStatus, admin, { operation: 'prepareEdit', id, page });
  const prepared = await edit({});
  assert.ok(prepared.modelos.some((m) => m.id === modelId(models - 1)));
  const editSteps = await find(models - 2, edit);
  const draft = { ...prepared.draft, areaId: areas[1], modeloId: modelId(models - 2) };
  const command = {
    operation: 'edit',
    id,
    expectedVersion: prepared.version,
    solicitudId: randomUUID(),
    draft,
  };
  await call(updateInventoryAssetStatus, admin, command);
  await call(updateInventoryAssetStatus, admin, command);
  rows.at(-1).zone = 1;
  counts.campus[0]--;
  counts.campus[1]++;
  counts.categorias[1]--;
  counts.categorias[0]++;
  await checkCounts();
  const reread = await edit({});
  assert.equal(reread.draft.modeloId, modelId(models - 2));
  assert.equal(reread.draft.areaId, areas[1]);
  assert.equal(reread.version, 1);
  record('selectors', { createSteps, editSteps, ms: elapsed(start), counts });
  return id;
}

// Observe only projections returned by the SDK in this local process. Aggregations,
// index scans, billing and reads inside the emulator are intentionally excluded.
async function search(area, term, expected, identity = admin, archived = false) {
  const reads = { projectedAssets: 0, modelRefs: 0 };
  const client = new Proxy(db, {
    get(target, key) {
      if (key !== 'runTransaction') return Reflect.get(target, key, target);
      return (run, options) =>
        target.runTransaction(
          (tx) =>
            run(
              new Proxy(tx, {
                get(t, k) {
                  if (k === 'get')
                    return async (query) => {
                      const result = await t.get(query);
                      if (result.docs?.[0]?.ref.parent.id === 'activos')
                        reads.projectedAssets += result.size;
                      return result;
                    };
                  if (k === 'getAll')
                    return async (...args) => {
                      const result = await t.getAll(...args);
                      reads.modelRefs += result.filter(
                        (doc) => doc.ref.parent.id === 'modelos_activos',
                      ).length;
                      return result;
                    };
                  const item = t[k];
                  return typeof item === 'function' ? item.bind(t) : item;
                },
              }),
            ),
          options,
        );
    },
  });
  const start = performance.now();
  const page = await list(
    { view: archived ? 'historico' : 'activo', search: term, ...(area ? { areaId: area } : {}) },
    identity,
    client,
  );
  assert.equal(page.total, expected.length, term);
  assert.deepEqual(
    page.items.map((r) => r.id),
    expected.slice(0, 25).map((r) => r.id),
  );
  assert.equal(Boolean(page.next), expected.length > 25);
  const ms = elapsed(start);
  record('search', { area, term, archived, total: page.total, ms, ...reads });
  return reads.projectedAssets;
}
async function searches() {
  const active = rows.filter((r) => !r.archived);
  const local = active.filter((r) => r.zone === 0);
  const subset = local.filter((r) => r.marker);
  const cold = await search(areas[0], 'faro', subset, limited);
  assert.equal(cold, local.length);
  // Vary the spelling to bypass the page cache while reusing the normalized slice.
  const again = await search(areas[0], 'FÁRO', subset, limited);
  assert.equal(again, 0);
  await search(
    null,
    'faro',
    active.filter((r) => r.marker),
  );
  await search(
    null,
    'faro',
    rows.filter((r) => r.archived && r.marker),
    admin,
    true,
  );
  await search(null, 'faro', subset, limited);
  await search(
    null,
    'faro',
    active.filter((r) => r.marker),
  );
  await search(
    null,
    'custodio',
    active.filter((r) => r.assigned),
  );
  const foreign = active.find((r) => r.zone === 1);
  assert.ok(foreign);
  await search(null, foreign.placa, [], limited);
  await assert.rejects(detail(foreign.id, limited), { code: 'not-found' });
  const scoped = await list({}, limited);
  assert.equal(scoped.total, local.length);
  assert.deepEqual(
    scoped.items.map((r) => r.id),
    local.slice(0, 25).map((r) => r.id),
  );
  await operator.update({ areaIds: [] });
  assert.equal((await list({}, limited)).total, 0);
  await search(null, 'faro', [], limited);
  await operator.update({ activo: false });
  await assert.rejects(list({}, limited), { code: 'permission-denied' });
  await operator.update({ activo: true, areaIds: [areas[0]] });
  record('territory', { visible: local.length, foreign: 0, revoked: 0 });
}
async function custody(id) {
  const start = performance.now();
  const send = (data, identity = limited) => call(manageInventoryCustody, identity, data);
  const assign = {
    operation: 'assign',
    id,
    expectedVersion: 1,
    solicitudId: randomUUID(),
    recipientId: holder,
    confirmarDisponibilidad: false,
  };
  await assert.rejects(send(assign), { code: 'not-found' });
  await operator.update({ areaIds: [areas[0], areas[1]] });
  await send(assign);
  await send(assign);
  const transfer = {
    operation: 'transfer',
    id,
    expectedVersion: 2,
    custodyId: assign.solicitudId,
    solicitudId: randomUUID(),
    recipientId: areas[0],
    destination: 'area',
    revisionDestino: (await send({ operation: 'physical', id })).items.find(
      (r) => r.id === areas[0],
    ).revisionDestino,
  };
  await assert.rejects(send({ ...transfer, recipientId: areas[2] }), { code: 'permission-denied' });
  await send(transfer);
  await send(transfer);
  const back = {
    operation: 'transfer',
    id,
    expectedVersion: 3,
    custodyId: transfer.solicitudId,
    solicitudId: randomUUID(),
    recipientId: holder,
  };
  await operator.update({ areaIds: [areas[1]] });
  await assert.rejects(send(back), { code: 'permission-denied' });
  await operator.update({ areaIds: [areas[0], areas[1]] });
  await send(back);
  const returned = {
    operation: 'return',
    id,
    expectedVersion: 4,
    custodyId: back.solicitudId,
    solicitudId: randomUUID(),
  };
  await send(returned);
  await send(returned);
  const { item } = await detail(id, limited);
  assert.equal(item.asignado, false);
  assert.equal(item.custodiaId, null);
  assert.equal(item.version, 5);
  assert.equal(item.historial.length, 3);
  for (const [i, key] of [assign, transfer, back].entries()) {
    const entry = item.historial.find((r) => r.id === key.solicitudId);
    assert.equal(entry.salida, i === 2 ? 'devuelta' : 'transferida');
    assert.equal(entry.tipoDestino, i === 1 ? 'area' : 'persona');
    assert.ok(entry.entrega && entry.devolucion);
  }
  assert.equal(
    (
      await db
        .collection('activos/' + id + '/operaciones_custodia')
        .count()
        .get()
    ).data().count,
    4,
  );
  await checkCounts();
  record('custody', { ms: elapsed(start), history: 3, operations: 4, version: item.version });
}

async function validate() {
  const start = performance.now();
  await setup();
  record('fixtures', { ms: elapsed(start), models, assetsBeforeCreate: rows.length });
  await checkCounts();
  const repository = createAdminAssetModelsRepository(db);
  if (!expanded)
    await walk(
      'models',
      Array.from({ length: models }, (_, i) => modelId(i)),
      10,
      (cursor) => listAssetModels(admin, { repository }, { cursor: cursor ?? null }),
    );
  const id = await selectAndSave();
  assert.equal(rows.length, assets);
  assert.equal((await db.collection('activos').count().get()).data().count, assets);
  for (const [i, n] of distribution.entries()) {
    const count = await db.collection('activos').where('areaId', '==', areas[i]).count().get();
    assert.equal(count.data().count, n);
  }
  if (expanded)
    await measures.measure({
      db,
      list,
      admin,
      limited,
      rows,
      operator,
      areas,
      record,
      models,
      assets,
      detail,
    });
  else await searches();
  await custody(id);
  if (!expanded)
    for (const view of ['activo', 'historico']) {
      const selected = rows.filter((r) => r.archived === (view === 'historico'));
      await walk(
        view,
        selected.map((r) => r.id),
        25,
        (cursor) => list({ view, ...(cursor ? { cursor } : {}) }),
      );
    }
  record('passed', {
    models,
    assets,
    available: rows.filter((r) => !r.archived && !r.assigned).length,
    assigned: rows.filter((r) => r.assigned).length,
    archived: rows.filter((r) => r.archived).length,
    distribution,
    ms: elapsed(start),
    nodeMaxRssMiB: round(process.resourceUsage().maxRSS / 1024),
    finalHeapMiB: mb(process.memoryUsage().heapUsed),
  });
}
try {
  await validate();
} finally {
  await deleteApp(app);
}
