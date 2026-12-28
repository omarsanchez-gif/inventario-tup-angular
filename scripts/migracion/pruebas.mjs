import assert from 'node:assert/strict';
import test from 'node:test';
import { listCategories } from '../../functions/lib/admin-categories.js';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { authorize, controls, digest, execute, sha, validTime } from './core.mjs';
import { classify, fields, prepare, returnPlan, simulate, validate } from './categorias.mjs';
import { emulator, staging } from './firestore.mjs';

const rev = { base: 'base-sintetica', validator: 'sintetico', mechanism: 'v1' };
function fixture(before) {
  const source = { before: 'zip-ficticio', after: 'zip-ficticio', categories: [] };
  const version = {
    lote: 'ensayo',
    base: rev.base,
    validator: rev.validator,
    origen: source.before,
    proyecto: 'inventario-stg',
    pc: before.protected,
    saldo: digest(before),
    vigencia: '2030-01-01T00:00:00Z',
    altas: [],
    idsPropuestos: [],
    conservar: [],
  };
  const table = [];
  for (let id = 1; id <= 165; id++) {
    const name = 'Sede ficticia ' + id,
      key = ['sintetica', 'categories', id],
      normal = fields(name, null).nombreNormalizado;
    const row = {
      id,
      name,
      notes: id === 7 ? '   ' : null,
      type: id > 144 ? 'otro' : 'asset',
      deleted: id > 124 && id <= 144,
      models: id <= 120 ? 1 : 0,
      active: 0,
      archived: 0,
    };
    source.categories.push(row);
    let proposal = null;
    if (id <= 5) {
      version.idsPropuestos.push(id);
      proposal = {
        idPropuesto: before.protected,
        nombre: 'Equipo QA',
        conservar: true,
        requiereResponsiva: true,
      };
    } else if (id <= 120) {
      proposal = {
        nombre: name,
        notas: null,
        requiereResponsiva: id === 6,
        activo: true,
        cantidadActivos: 0,
      };
      version.altas.push({ idOrigen: id, ...proposal });
    } else version.conservar.push(id);
    table.push({ ...row, key, normal, hash: digest([key, normal, row]), proposal });
  }
  const matrix = { version, table, destino: before, huella: digest(version) };
  return prepare(matrix, source, matrix.huella, rev);
}
const old = [
  { id: 'qa1', nombre: 'Equipo QA', requiereResponsiva: true, cantidadActivos: 6 },
  { id: 'qa2', nombre: 'Otra QA', cantidadActivos: 0 },
].map((r) => ({ ...r, activo: true, nombreNormalizado: fields(r.nombre, null).nombreNormalizado }));
const keys = old.map((c) => ({
  id: sha(c.nombreNormalizado),
  categoriaId: c.id,
  nombreNormalizado: c.nombreNormalizado,
}));
const prior = { categories: old, keys, protected: 'qa1' };
const plan = fixture(prior);
test('5 equivalencias, 115 altas desactivan responsiva y 45 retenciones', () => {
  assert.equal(plan.body.links.filter((l) => l.id === 'qa1').length, 5);
  assert.equal(plan.body.links.filter((l) => l.operation === 'retener').length, 45);
  assert.equal(plan.body.entries.length, 115);
  assert(
    plan.body.entries.every((e) => !e.data.requiereResponsiva && e.data.cantidadActivos === 0),
  );
  assert.deepEqual(fixture(prior), plan);
  assert.equal(simulate(plan).repeat, 0);
});
test('rechaza acentos y espacios equivalentes, nombre y notas fuera de límite', () => {
  const bad = structuredClone(plan);
  bad.body.entries[0].data = fields('SÉDE   ficticia 7'.replace(/ +/g, ' '), null);
  bad.body.entries[0].key = bad.body.entries[1].key;
  assert.equal(
    fields('SÉDE ficticia 7', null).nombreNormalizado,
    bad.body.entries[1].data.nombreNormalizado,
  );
  assert.throws(() => fields('x  y', null));
  assert.throws(() => fields('a'.repeat(121), null));
  assert.throws(() => fields('A', 'x'.repeat(1001)));
  bad.body.links.find((l) => l.id === bad.body.entries[0].id).name =
    bad.body.entries[0].data.nombre;
  bad.fingerprint = digest(bad.body);
  assert.throws(() => validate(bad, bad.fingerprint, rev), /reserva/);
});
test('alteración de un campo, firma y revisión de código', () => {
  const bad = structuredClone(plan);
  bad.body.entries[0].data.requiereResponsiva = true;
  assert.throws(() => validate(bad, plan.fingerprint, rev));
  assert.throws(() => validate(plan, 'otra', rev));
  assert.throws(() => validate(plan, plan.fingerprint, { ...rev, mechanism: 'v2' }));
});
test('rechaza destino implícito, producción, otra base, otro módulo y emulador remoto', async () => {
  for (const patch of [
    { project: undefined },
    { project: 'prod' },
    { database: 'otra' },
    { module: 'otro' },
  ])
    await assert.rejects(
      staging(
        { project: 'inventario-stg', database: '(default)', module: 'categorias', ...patch },
        plan,
      ),
      /Destino/,
    );
  assert.throws(() => emulator(plan, 'example.com:8080'));
});
test('acta caducada, evidencia modificada, identidad y autorización incompleta', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ensayo-categorias-')),
    approval = join(dir, 'acta.json'),
    now = Date.parse('2026-12-28T15:00:00Z');
  const act = {
    from: '2026-12-28T14:30:00Z',
    until: '2026-12-28T16:00:00Z',
    project: 'inventario-stg',
    database: '(default)',
    module: 'categorias',
    responsible: plan.body.responsible,
    identity: 'qa',
    fingerprint: plan.fingerprint,
    recoveryPoint: 'qa',
    controls: {},
  };
  const opts = { ...act, approval, confirm: plan.fingerprint };
  const save = () => {
    writeFileSync(approval, JSON.stringify(act));
    opts.seal = digest(act);
  };
  save();
  assert.throws(() => authorize(plan, opts, 'qa', now), /CA-12/);
  for (const id of controls) {
    writeFileSync(join(dir, id), id);
    act.controls[id] = { file: id, accepted: true, reference: id, sha256: sha(id) };
  }
  save();
  authorize(plan, opts, 'qa', now);
  assert.throws(() => authorize(plan, opts, 'no', now));
  assert.throws(() => validTime(act, plan.body.until, now + 3600000));
  writeFileSync(join(dir, 'CA-12'), 'cambio');
  assert.throws(() => authorize(plan, opts, 'qa', now), /CA-12/);
});
const host = process.env.FIRESTORE_EMULATOR_HOST;
const project = 'demo-inventario-tup';
const root = 'projects/' + project + '/databases/(default)/documents';
async function call(suffix, body, method = 'POST') {
  assert.match(host, /^127\.0\.0\.1:[1-9]\d{3,4}$/);
  const r = await fetch('http://' + host + suffix, {
    method,
    redirect: 'error',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert(r.ok, 'Emulador ' + r.status);
}
const commit = (writes) => call('/v1/' + root + ':commit', { writes });
const remove = (collection, id) => ({ delete: root + '/' + collection + '/' + id });
function insert(collection, { id, ...data }) {
  const fields = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      typeof v === 'string'
        ? { stringValue: v }
        : typeof v === 'boolean'
          ? { booleanValue: v }
          : { integerValue: String(v) },
    ]),
  );
  return { update: { name: root + '/' + collection + '/' + id, fields } };
}
async function reset() {
  await call('/emulator/v1/' + root, undefined, 'DELETE');
  await commit([
    ...old.map((c) => insert('categorias', c)),
    ...keys.map((k) => insert('categorias_nombres', k)),
  ]);
  const baseline = await emulator(plan, host).read();
  const p = fixture(baseline);
  return {
    plan: p,
    store: emulator(p, host),
    guard: () => validate(p, p.fingerprint, rev),
    save: () => {},
    action: 'apply',
    classify,
  };
}
test('Firestore aislado · demo local', async (t) => {
  assert.match(host ?? '', /^127\.0\.0\.1:\d+$/, 'Ejecutar con Firestore Emulator');
  await t.test('2 → 117, repetir 0, preparar y probar retorno protegido', async () => {
    const x = await reset(),
      r = await execute(x);
    assert.equal(r.written, 115);
    assert.equal(r.categories, 117);
    assert.equal(r.keys, 117);
    assert.equal((await execute({ ...x, action: 'resume' })).written, 0);
    const after = await x.store.read();
    const view = await listCategories(
      { uid: 'qa', role: 'admin', authorized: true },
      {
        repository: {
          hasCanonicalPermission: async () => true,
          list: async (limit) =>
            after.categories.slice(0, limit).map((c) => ({ ...c, documentId: c.id })),
        },
      },
    );
    assert.equal(simulate(x.plan, after).proposed, 0);
    assert.equal(view.total, 117);
    assert.equal(view.maxSupported, 500);
    assert.equal(new Set(view.items.map((c) => c.documentId)).size, 117);
    assert.equal(view.items.filter((c) => c.requiereResponsiva).length, 1);
    assert.throws(() => returnPlan(x.plan, after, 'otra'));
    const rollback = returnPlan(x.plan, after, r.snapshot);
    await commit(
      rollback.pairs.flatMap((e) => [
        { ...remove('categorias', e.id), currentDocument: { updateTime: e.version } },
        { ...remove('categorias_nombres', e.key), currentDocument: { updateTime: e.version } },
      ]),
    );
    assert.deepEqual(await x.store.read(), x.plan.body.before);
  });
  await t.test('reserva ocupada e inactiva con nombre equivalente', async () => {
    const x = await reset(),
      e = x.plan.body.entries[0];
    await commit([
      insert('categorias_nombres', {
        id: e.key,
        categoriaId: 'ocupado',
        nombreNormalizado: e.data.nombreNormalizado,
      }),
    ]);
    await assert.rejects(execute(x));
    assert.equal((await x.store.read()).categories.length, 2);
    await commit([
      insert('categorias', {
        id: 'ocupado',
        nombre: '  SÉDE  ficticia 6 ',
        nombreNormalizado: e.data.nombreNormalizado,
        activo: false,
      }),
    ]);
    await assert.rejects(execute(x));
  });
  await t.test('fallo antes del commit y reanudación', async () => {
    const x = await reset();
    let n = 0;
    await assert.rejects(
      execute({
        ...x,
        guard: () => {
          if (++n === 2) throw Error('fallo intermedio');
        },
      }),
      /intermedio/,
    );
    assert.deepEqual(await x.store.read(), x.plan.body.before);
    assert.equal((await execute({ ...x, action: 'resume' })).written, 115);
  });
  await t.test('respuesta perdida y relectura previa al reintento', async () => {
    const x = await reset();
    const store = {
      ...x.store,
      create: async (...args) => {
        await x.store.create(...args);
        throw Error('respuesta perdida');
      },
    };
    const result = await execute({ ...x, store });
    assert.equal(result.state, 'after');
    assert.equal(result.uncertain, true);
    assert.equal((await execute({ ...x, action: 'resume' })).written, 0);
  });
  await t.test('dos ejecutores concurrentes, un solo commit', async () => {
    const x = await reset();
    const results = await Promise.allSettled([execute(x), execute(x)]);
    assert.equal(results.filter((r) => r.value?.written === 115).length, 1);
    assert.equal(classify(x.plan, await x.store.read()).state, 'after');
  });
  await t.test('par incompleto bloquea cualquier alta de reanudación', async () => {
    const x = await reset();
    await execute(x);
    const last = x.plan.body.entries.at(-1);
    await commit([remove('categorias_nombres', last.key)]);
    const partial = await x.store.read();
    await assert.rejects(execute({ ...x, action: 'resume' }), /parcial/);
    assert.deepEqual(await x.store.read(), partial);
  });
  await t.test('cambio del contador preexistente detiene el lote', async () => {
    const x = await reset();
    await commit([insert('categorias', { ...old[0], cantidadActivos: 7 })]);
    await assert.rejects(execute(x), /protegido/);
    assert.equal((await x.store.read()).categories.length, 2);
  });
  await t.test('edición posterior bloquea reanudación y retorno', async () => {
    const x = await reset(),
      r = await execute(x),
      e = x.plan.body.entries[0];
    await commit([insert('categorias', { id: e.id, nombre: 'Edición posterior' })]);
    await assert.rejects(execute({ ...x, action: 'resume' }));
    const actual = await x.store.read();
    assert.throws(() => returnPlan(x.plan, actual, r.snapshot));
    assert.equal(actual.categories.find((c) => c.id === e.id).nombre, 'Edición posterior');
  });
});
