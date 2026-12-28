import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { authorize, digest, sha, execute } from './core.mjs';
import { emulator, staging } from './firestore.mjs';
import { draft } from './fabricantes.mjs';
import { code, prepare, classify, simulate, returnPlan, validate } from './lote-fabricantes.mjs';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const db = 'projects/demo-inventario-tup/databases/(default)/documents';
const rev = { base: 'sintética' };
async function call(suffix, options) {
  assert.match(host, /^127\.0\.0\.1:[1-9]\d{3,4}$/);
  const r = await fetch('http://' + host + suffix, {
    ...options,
    redirect: 'error',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  });
  assert(r.ok, 'Emulador ' + r.status);
}
const demo = { body: { module: 'fabricantes' } };
async function init() {
  await call('/emulator/v1/' + db, { method: 'DELETE' });
  const writes = [];
  for (const id of ['demo01', 'demo02']) {
    const nombre = 'Prueba ' + id,
      n = nombre.toLowerCase();
    for (const [path, fields] of [
      [
        'fabricantes/' + id,
        {
          nombre: { stringValue: nombre },
          nombreNormalizado: { stringValue: n },
          activo: { booleanValue: true },
          notas: { nullValue: null },
        },
      ],
      [
        'fabricantes_nombres/' + sha(n),
        { fabricanteId: { stringValue: id }, nombreNormalizado: { stringValue: n } },
      ],
    ]) {
      writes.push({
        update: { name: db + '/' + path, fields },
        currentDocument: { exists: false },
      });
    }
  }
  await call('/v1/' + db + ':commit', { method: 'POST', body: JSON.stringify({ writes }) });
  const prior = await emulator(demo, host).read();
  const names = Array.from({ length: 129 }, (_, i) => 'Marca sintética ' + i);
  const rows = Array.from({ length: 145 }, (_, i) => ({
    id: i + 1,
    name: 'Origen ' + i,
    status: i === 144 ? 'baja' : 'vigente',
    dest: i < 117 ? names[i] : null,
    hash: sha(String(i)),
    reason: 'ejemplo',
  }));
  const proposals = names.map((nombre) => ({
    nombre,
    sources: rows.filter((r) => r.dest === nombre).map((r) => r.id),
  }));
  const entries = await Promise.all(
    names.slice(0, 112).map(async (nombre) => {
      const data = await draft(nombre, null);
      return {
        data,
        proposedId: sha(nombre).slice(0, 32),
        reservation: sha(data.nombreNormalizado),
      };
    }),
  );
  const manifest = { source: 'dummy', entries },
    source = { manifest, sha256: digest(manifest) };
  const version = {
    batch: 'ensayo',
    source: 'dummy',
    project: 'inventario-stg',
    database: '(default)',
    base: rev.base,
    before: digest(prior),
    initial: source.sha256,
    proposals,
    additional: names.slice(117).map((name) => ({ name, evidence: ['demo'], refs: [1] })),
    total: 131,
    cost: 0.004,
    identity: sha('demo'),
    service: 'demo',
    hosting: 'demo',
    responsible: 'Coordinación de Sistemas',
    from: '2026-01-01',
    until: '2026-01-02',
  };
  const plan = await prepare({ version, rows, prior }, source, digest({ version, rows }), rev);
  const store = emulator(plan, host);
  const go = (s = store, action = 'apply', guard = () => validate(plan, plan.fingerprint, rev)) =>
    execute({ plan, store: s, guard, save: () => {}, action, classify });
  return { plan, store, prior, go };
}
test('Fabricantes · transacción local', async (t) => {
  await t.test('sin modo explícito solo simula, incluso sin acceso a fetch', async () => {
    const { plan, store, prior } = await init();
    plan.body.revision = code();
    plan.fingerprint = digest(plan.body);
    const dir = mkdtempSync(join(tmpdir(), 'demo-fab-'));
    const file = join(dir, 'demo.json');
    writeFileSync(file, JSON.stringify(plan), { flag: 'wx' });
    const result = execFileSync(
      process.execPath,
      [
        '--no-experimental-fetch',
        'scripts/migracion/cli.mjs',
        '--dir',
        dir,
        '--module',
        'fabricantes',
        '--manifest',
        file,
        '--fingerprint',
        plan.fingerprint,
      ],
      { encoding: 'utf8' },
    );
    assert.match(result, /proposed: 129/);
    assert.match(result, /repeat: 0/);
    assert.deepEqual(await store.read(), prior);
  });
  await t.test('normalización, duplicados y las dos reservas previas', async () => {
    const { plan } = await init();
    assert.equal((await draft('  Tec   Á  ', null)).nombreNormalizado, 'tec a');
    for (const name of ['Prueba demo01', 'PRUÉBA DEMO02', 'Marca sintética 0']) {
      const b = structuredClone(plan.body),
        d = await draft(name, null);
      Object.assign(b.entries[1], { data: d, key: sha(d.nombreNormalizado) });
      const pin = digest(b);
      assert.throws(() => validate({ body: b, fingerprint: pin }, pin, rev));
    }
    assert.equal(simulate(plan).repeat, 0);
  });
  await t.test('destino, módulo, huella y cambio de código', async () => {
    const { plan } = await init();
    for (const p of [{ project: 'otro' }, { database: 'otra' }, { module: 'otros' }])
      await assert.rejects(() =>
        staging(
          { project: 'inventario-stg', database: '(default)', module: 'fabricantes', ...p },
          plan,
        ),
      );
    assert.throws(() => validate(plan, 'otra', rev));
    assert.throws(() => validate(plan, plan.fingerprint, {}));
    assert.throws(() => emulator(plan, 'example.net:8080'));
  });
  await t.test('no admite intercambiar adaptadores ni vincular la baja histórica', async () => {
    const { plan } = await init();
    for (const [module, other] of [
      ['categorias', 'fabricantes'],
      ['fabricantes', 'categorias'],
    ]) {
      const opts = { project: 'inventario-stg', database: '(default)', module };
      const crossed = { body: { module: other } };
      await assert.rejects(staging(opts, crossed), /Destino implícito/);
      assert.throws(() => authorize(crossed, opts), /Destino, base/);
    }
    const body = structuredClone(plan.body);
    body.entries[0].sources.push(body.excluded);
    const fingerprint = digest(body);
    assert.throws(() => validate({ body, fingerprint }, fingerprint, rev), /eliminada/);
  });
  await t.test('fallo previo al commit no deja pares parciales y admite reanudación', async () => {
    const { go, store, prior } = await init();
    let n = 0;
    await assert.rejects(
      go(store, 'apply', () => {
        if (++n === 2) throw Error('corte');
      }),
    );
    assert.deepEqual(await store.read(), prior);
    assert.equal((await go(store, 'resume')).written, 129);
  });
  await t.test('pérdida de respuesta, repetición sin escribir y retorno condicionado', async () => {
    const { plan, store, go } = await init();
    let calls = 0;
    const lose = {
      ...store,
      async create(...args) {
        calls++;
        await store.create(...args);
        throw Error('respuesta perdida');
      },
    };
    const result = await go(lose);
    assert(result.uncertain);
    assert.equal(result.state, 'after');
    assert.equal((await go(lose, 'resume')).written, 0);
    assert.equal(calls, 1);
    const after = await store.read();
    assert.equal(simulate(plan, after).proposed, 0);
    assert.equal(returnPlan(plan, after, result.snapshot).pairs.length, 129);
    after.items[0].modified = 'otra';
    assert.throws(() => returnPlan(plan, after, result.snapshot));
  });
  await t.test('dos clientes concurrentes solo crean un lote íntegro', async () => {
    const { store, plan, go } = await init();
    const runs = await Promise.allSettled([go(), go()]);
    const result = classify(plan, await store.read());
    assert.equal(
      runs.filter((x) => x.value?.written === 129).length,
      1,
      JSON.stringify([result.state, ...runs.map((r) => r.reason?.message ?? r.value.written)]),
    );
    assert.equal(result.count, 131);
    assert.equal((await go()).written, 0);
  });
});
