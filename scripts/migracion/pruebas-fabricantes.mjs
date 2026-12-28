import test from 'node:test';
import assert from 'node:assert/strict';
import { digest, sha } from './core.mjs';
import { draft, project, simulate } from './fabricantes.mjs';

const pin = sha('ejemplo');
const counts = (models = 0, active = 0, archived = 0) => ({
  models,
  active,
  archived,
  unknown: 0,
  deletedModels: 0,
  deletedAssets: 0,
  throughDeleted: 0,
  oldStatus: 0,
});
function sample(names) {
  const manufacturers = names.map((name, i) => ({
    name,
    id: i + 1,
    notes: null,
    deleted: false,
    activeFlag: null,
    stats: counts(1, 0, 1),
  }));
  const source = {
    manufacturers,
    before: pin,
    after: pin,
    tables: { manufacturers: names.length, models: names.length, assets: names.length },
    nullManufacturer: counts(),
    zeroManufacturer: counts(),
    dangling: counts(),
    missingModel: counts(),
  };
  return [
    source,
    {
      pin,
      instance: 'demo.invalid',
      rulings: manufacturers.map(({ name, id }) => ({
        id,
        name,
        kind: 'marca',
        reason: 'sintético',
      })),
    },
  ];
}
const empty = () => ({ kind: 'sintético', complete: true, items: [], keys: [] });
async function row(n) {
  const data = await draft('Fabricante QA ' + n, null);
  return { ref: n, data, reservation: sha(data.nombreNormalizado) };
}
test('contrato de nombre, diacríticos, espacios y notas', async () => {
  const r = await draft('  MÁRCA   QA  ', '  nota  ');
  assert.deepEqual(r, {
    nombre: 'MÁRCA QA',
    nombreNormalizado: 'marca qa',
    notas: 'nota',
    activo: true,
  });
  assert.equal((await draft('É', '   ')).notas, null);
  assert.equal((await draft('a'.repeat(120), 'a'.repeat(1000))).nombre.length, 120);
  for (const n of ['\t', '\u200b', '\u0301', 'z'.repeat(121)]) await assert.rejects(draft(n, null));
  await assert.rejects(draft('QA', 'x'.repeat(1001)));
});
test('se conservan duplicados y comercios sin altas', async () => {
  const [s, d] = sample(['Á B', 'a  b', 'Comercio QA']);
  d.rulings[2].kind = 'comercio';
  const a = await project(s, d);
  assert.deepEqual(a.conflicts, [[1, 2]]);
  assert.equal(a.proposals.length, 0);
  assert.equal(a.records.length, 3);
});
test('una variante en revisión no absorbe otra marca de archivo', async () => {
  const [s, d] = sample(['Marca QA', 'Marcca QA']);
  d.rulings[1].kind = 'variante';
  const a = await project(s, d);
  assert.equal(a.proposals.length, 1);
  assert.equal(a.records[0].usage, 'solo archivo');
  assert.equal(a.records[1].outcome, 'resolver clasificación');
});
test('bajas, uso incierto, sin uso e inactivas se conservan separadas', async () => {
  const [s, d] = sample(['Baja', 'Inactiva', 'Sin uso', 'Con anomalía']);
  s.manufacturers[0].deleted = true;
  s.manufacturers[1].activeFlag = '0';
  s.manufacturers[2].stats = counts();
  s.manufacturers[3].stats.oldStatus = 1;
  s.tables.models--;
  s.tables.assets--;
  const a = await project(s, d);
  assert.equal(a.proposals.length, 0);
  assert.equal(a.records.length, 4);
});
test('solo la referencia nula acreditada propone No especificado', async () => {
  const [s, d] = sample(['NULL']);
  d.rulings[0].kind = 'marcador';
  s.dangling = counts(1, 1);
  s.zeroManufacturer = counts(1, 1);
  s.tables.models += 2;
  s.tables.assets += 2;
  assert.equal((await project(s, d)).proposals.length, 0);
  s.nullManufacturer = counts(3, 2, 1);
  s.tables.models += 3;
  s.tables.assets += 3;
  const a = await project(s, d);
  assert.equal(a.proposals.length, 1);
  assert.equal(a.proposals[0].data.nombre, 'No especificado');
  assert.equal(a.proposals[0].ref[2], null);
});
test('colisión de la denominación autorizada requiere decisión', async () => {
  const [s, d] = sample(['No especificado']);
  s.nullManufacturer = counts(1, 1);
  s.tables.models++;
  s.tables.assets++;
  await assert.rejects(project(s, d), /colisión/);
});
test('rechaza cambio de huella, saldo, identidad o decisión', async () => {
  for (const tamper of [
    (s) => (s.after = 'x'),
    (s) => s.tables.assets++,
    (s) => (s.manufacturers[1].id = 1),
    (_, d) => (d.rulings[0].name = 'otra'),
    (_, d) => d.rulings.pop(),
  ]) {
    const [s, d] = sample(['A', 'B']);
    tamper(s, d);
    await assert.rejects(project(s, d));
  }
});
test('sin saldo completo de laboratorio no se simula', () => {
  for (const x of [
    undefined,
    { ...empty(), kind: 'remoto' },
    { ...empty(), complete: false },
    { ...empty(), nextPageToken: 'más' },
  ])
    assert.throws(() => simulate([], x));
});
test('preserva reservas inactivas y no sobrescribe diferencias', async () => {
  const a = await row(1),
    b = await row(2),
    f = simulate([a, b], empty()).fixture;
  f.items[0].activo = false;
  f.items[1].notas = 'anterior';
  const original = digest(f);
  const second = simulate([a, b], f);
  assert.equal(second.created, 0);
  assert.deepEqual(
    second.results.map((r) => r.state),
    ['inactivo', 'revisar'],
  );
  assert.equal(digest(second.fixture), original);
});
test('reserva ajena o propuesta repetida bloquea el ensayo', async () => {
  const p = await row(0);
  const a = simulate([p], empty());
  a.fixture.keys[0].fabricanteId = 'diferente';
  assert.throws(() => simulate([], a.fixture));
  assert.throws(() => simulate([p, p], empty()));
});
test('500 registros, repetición idéntica, sin truncar el 501', async () => {
  const ps = await Promise.all(Array.from({ length: 501 }, (_, i) => row(i)));
  const a = simulate(ps.slice(0, 500), empty());
  assert.equal(a.remaining, 0);
  const again = simulate(ps.slice(0, 500), a.fixture);
  assert.equal(again.created, 0);
  assert.deepEqual(again.fixture, a.fixture);
  assert.throws(() => simulate(ps, a.fixture), /Capacidad/);
  assert.throws(
    () =>
      simulate([], {
        ...a.fixture,
        items: [...a.fixture.items, a.fixture.items[0]],
        keys: [...a.fixture.keys, a.fixture.keys[0]],
      }),
    /Capacidad/,
  );
});
