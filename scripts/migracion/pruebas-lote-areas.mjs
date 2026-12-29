import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest, execute, authorize, sha } from './core.mjs';
import { areaKey, campusKey } from './areas.mjs';
import { emulator, staging } from './firestore.mjs';
import { code, prepare, simulate, classify, returnPlan, validate } from './lote-areas.mjs';

const host = process.env.FIRESTORE_EMULATOR_HOST,
  db = 'projects/demo-inventario-tup/databases/(default)/documents';
const rev = { base: 'local' },
  scope = {
    batch: 'sintético',
    identity: sha('demo'),
    responsible: 'Coordinación de Sistemas',
    original: sha('A'),
    source: sha('B'),
    mandate: sha('C'),
    recovery: sha('D'),
    cost: 0.005,
    service: 'demo',
    hosting: 'local',
    from: '2026-01-01',
    until: '2026-01-02',
  };
async function call(path, writes) {
  assert.match(host, /^127\.0\.0\.1:[1-9]\d{3,4}$/);
  const r = await fetch('http://' + host + path, {
    method: writes ? 'POST' : 'DELETE',
    redirect: 'error',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: writes ? JSON.stringify({ writes }) : undefined,
  });
  assert.equal(r.status, 200);
}
const commit = (writes) => call('/v1/' + db + ':commit', writes);
function put(path, values) {
  return {
    update: {
      name: db + '/' + path,
      fields: Object.fromEntries(
        Object.entries(values).map(([k, v]) => [
          k,
          typeof v === 'string'
            ? { stringValue: v }
            : typeof v === 'boolean'
              ? { booleanValue: v }
              : { integerValue: String(v) },
        ]),
      ),
    },
    currentDocument: { exists: false },
  };
}
async function setup() {
  await call('/emulator/v1/' + db);
  const writes = [],
    items = [];
  for (const id of ['A', 'B']) {
    writes.push(
      put('campus/' + id, {
        codigo: id,
        nombre: id,
        activo: true,
        codigoNormalizado: id,
        nombreNormalizado: id.toLowerCase(),
        cantidadAreas: id === 'A' ? 2 : 0,
        cantidadActivos: 7,
        notas: 'intactas',
      }),
    );
    for (const tipo of ['codigo', 'nombre']) {
      const valorNormalizado = tipo === 'codigo' ? id : id.toLowerCase();
      writes.push(
        put('campus_claves/' + campusKey(tipo, valorNormalizado), {
          campusId: id,
          tipo,
          valorNormalizado,
        }),
      );
    }
  }
  for (const id of ['a', 'b']) {
    const nombre = id === 'a' ? 'Sala de ejemplo' : 'Soporte',
      nombreNormalizado = nombre.toLowerCase();
    writes.push(
      put('areas/' + id, {
        campusId: 'A',
        nombre,
        nombreNormalizado,
        activo: true,
        notas: 'previas',
      }),
      put('areas_claves/' + areaKey('A', nombreNormalizado), {
        campusId: 'A',
        areaId: id,
        nombreNormalizado,
      }),
    );
    items.push({ campusId: 'A', ref: id, ids: [items.length + 1], name: nombre });
  }
  await commit(writes);
  const before = await emulator({ body: { module: 'areas' } }, host).read();
  for (let i = 0; i < 27; i++)
    items.push({
      campusId: i < 15 ? 'A' : 'B',
      ref: 'r' + i,
      ids: i === 15 ? [18, 30, 31] : [i + 3],
      name: i === 15 ? 'Soporte' : 'Unidad ' + i,
    });
  const plan = await prepare(before, items, scope, rev),
    store = emulator(plan, host);
  const go = (s = store, action = 'apply', guard = () => validate(plan, plan.fingerprint, rev)) =>
    execute({ plan, store: s, guard, action, classify, save: () => {} });
  return { plan, store, go, before };
}
test('Áreas · equivalencia semántica conserva la sala previa y hay un solo par por sede', async () => {
  const { plan, store, go, before } = await setup();
  assert.equal(plan.body.links.find((l) => l.sources[0] === 1).id, 'a');
  assert.equal(simulate(plan).repeatCounters, 0);
  assert.equal((await go()).written, 27);
  const s = await store.read();
  assert.deepEqual(
    s.areas.filter((x) => ['a', 'b'].includes(x.id)),
    before.areas,
  );
  assert.deepEqual(
    s.campus.map((c) => [c.cantidadAreas, c.cantidadActivos, c.notas]),
    [
      [17, 7, digest('intactas')],
      [12, 7, digest('intactas')],
    ],
  );
  assert.equal(s.areas.filter((x) => x.nombre === 'Soporte').length, 2);
  assert.equal(s.areas_claves.length, 29);
  assert.equal((await go(store, 'resume')).written, 0);
  assert.deepEqual(await store.read(), s);
});
test('Áreas · el CLI sin acción simula con la red deshabilitada', async () => {
  const { plan, store, before } = await setup();
  const dir = mkdtempSync(join(tmpdir(), 'demo-areas-'));
  const manifest = join(dir, 'plan.json');
  const body = { ...plan.body, revision: code() };
  const fingerprint = digest(body);
  writeFileSync(manifest, JSON.stringify({ body, fingerprint }), { flag: 'wx' });
  const result = execFileSync(
    process.execPath,
    [
      '--no-experimental-fetch',
      'scripts/migracion/cli.mjs',
      '--module',
      'areas',
      '--dir',
      dir,
      '--manifest',
      manifest,
      '--fingerprint',
      fingerprint,
    ],
    { encoding: 'utf8' },
  );
  assert.match(result, /proposed: 27/);
  assert.match(result, /repeatCounters: 0/);
  assert.deepEqual(await store.read(), before);
});
test('Áreas · dos operadores con la misma lectura inicial no duplican el lote', async () => {
  const { go, store } = await setup();
  const delayed = {
    ...store,
    async create(...args) {
      assert.equal((await go()).written, 27);
      return store.create(...args);
    },
  };
  const reconciled = await go(delayed);
  assert.equal(reconciled.state, 'after');
  assert.equal(reconciled.uncertain, true);
  const current = await store.read();
  assert.equal(current.areas_claves.length, 29);
  assert.deepEqual(
    current.campus.map((c) => c.cantidadAreas),
    [17, 12],
  );
});
test('Áreas · rechaza reserva interpuesta antes de la transacción', async () => {
  const { store, go, plan } = await setup(),
    e = plan.body.entries[0];
  const collision = {
    ...store,
    async create(...args) {
      await commit([
        put('areas_claves/' + e.key, {
          areaId: 'otra',
          campusId: 'A',
          nombreNormalizado: e.data.nombreNormalizado,
        }),
      ]);
      return store.create(...args);
    },
  };
  await assert.rejects(go(collision));
  const s = await store.read();
  assert.equal(s.areas.length, 2);
  assert.deepEqual(s.campus, plan.body.before.campus);
});
test('Áreas · conflicto de versión, sede inactiva, contador incoherente, módulo y destino', async () => {
  const { plan } = await setup();
  for (const change of [
    (b) => (b.before.campus[0].activo = false),
    (b) => b.before.campus[1].cantidadAreas++,
    (b) => (b.entries[1].key = b.entries[2].key),
    (b) => (b.project = 'otro'),
    (b) => (b.database = 'otra'),
    (b) => (b.module = 'categorias'),
  ]) {
    const body = structuredClone(plan.body);
    change(body);
    const fingerprint = digest(body);
    assert.throws(() => validate({ body, fingerprint }, fingerprint, rev));
  }
  for (const module of ['categorias', 'fabricantes']) {
    const o = { project: 'inventario-stg', database: '(default)', module };
    assert.throws(() => authorize(plan, o), /módulo/);
    await assert.rejects(staging(o, plan), /Destino/);
  }
  const s = structuredClone(plan.body.before);
  s.areas[0].modified = 'cambio';
  assert.throws(() => classify(plan, s));
});
test('Áreas · falla antes de confirmar, reanuda, concilia respuesta perdida y protege retorno', async () => {
  const { plan, store, go, before } = await setup();
  let n = 0;
  await assert.rejects(
    go(store, 'apply', () => {
      if (++n === 2) throw Error('interrupción');
    }),
  );
  assert.deepEqual(await store.read(), before);
  const lost = {
    ...store,
    async create(...args) {
      await store.create(...args);
      throw Error('pérdida de respuesta');
    },
  };
  const result = await go(lost, 'resume');
  assert(result.uncertain);
  assert.equal(result.state, 'after');
  assert.equal((await go()).written, 0);
  const s = await store.read(),
    back = returnPlan(plan, s, result.snapshot);
  assert.deepEqual(
    back.counters.map((c) => c.value),
    [2, 0],
  );
  assert.equal(back.pairs.length, 27);
  assert.throws(() => returnPlan(plan, s, 'distinta'));
  s.campus[0].cantidadActivos++;
  assert.throws(() => returnPlan(plan, s, result.snapshot));
});
