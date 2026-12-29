import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, campusKey, territory, validateState, limit } from './areas.mjs';
function fixture() {
  const campus = ['A', 'B'].map((id) => ({
    id,
    codigo: id,
    codigoNormalizado: id,
    nombre: id,
    nombreNormalizado: id.toLowerCase(),
    activo: true,
    cantidadAreas: 0,
  }));
  const campus_claves = campus.flatMap((c) =>
    ['nombre', 'codigo'].map((tipo) => {
      const valorNormalizado = c[tipo + 'Normalizado'];
      return { id: campusKey(tipo, valorNormalizado), campusId: c.id, valorNormalizado, tipo };
    }),
  );
  return { campus, campus_claves, areas: [], areas_claves: [] };
}
const p = (ref = 'x', campusId = 'A', name = '  Cómputo    local ') => ({ ref, campusId, name });
test('homónimos por sede, acentos, espacios y repetición', async () => {
  const empty = fixture(),
    a = await simulate(empty, [p(), p('y', 'B')]);
  assert.equal(a.created, 2);
  assert.equal(a.rows[0].normal, 'computo local');
  assert.equal(empty.areas.length, 0);
  const repeat = await simulate(a.after, [p('x', 'A', 'COMPUTO LOCAL'), p('y', 'B')]);
  assert.equal(repeat.created, 0);
  assert.deepEqual(repeat.after, a.after);
});
test('sin duplicados en una misma sede', async () => {
  await assert.rejects(simulate(fixture(), [p(), p('y', 'A', 'COMPUTO LOCAL')]), /Duplicado/);
});
test('sede inactiva, sin creación', async () => {
  const s = fixture();
  s.campus[0].activo = false;
  const r = await simulate(s, [p()]);
  assert.equal(r.created, 0);
  assert.deepEqual(r.after, s);
});
test('reserva ajena o ausente y contador distinto detienen la proyección', async () => {
  const { after } = await simulate(fixture(), [p()]);
  for (const change of [
    (s) => (s.areas_claves[0].areaId = 'otra'),
    (s) => s.areas_claves.pop(),
    (s) => (s.campus_claves[0].campusId = 'B'),
    (s) => s.campus[0].cantidadAreas++,
  ]) {
    const s = structuredClone(after);
    change(s);
    assert.throws(() => validateState(s));
  }
});
test('el área inactiva cuenta, conserva su reserva y la historia queda fuera', async () => {
  const { after } = await simulate(fixture(), [p()]);
  after.areas[0].activo = false;
  const b = await simulate(after, [p(), { ...p('h'), historical: true }]);
  assert.deepEqual(b.after, after);
  assert.deepEqual(
    b.rows.map((x) => x.action),
    ['área inactiva', 'histórico'],
  );
});
test('lugar físico y adscripción distintos, iguales o sin equivalencia', async () => {
  assert.equal(territory({ base: '1', current: '2' }), 'distintas');
  assert.equal(territory({ base: '1', current: '1' }), 'iguales');
  assert.equal(territory({ base: 'null', current: '1' }), 'solo actual');
  assert.equal(territory({ base: '9', current: 'null' }), 'solo predeterminada');
  const row = { base: 'null', current: 'null', type: 'person', state: 'archived' };
  assert.equal(territory(row), 'excepción sin ubicación');
  assert.equal(row.type, 'person');
  assert.equal((await simulate(fixture(), [p('xy', null)])).created, 0);
});
test('se usa el límite real y se rechazan el exceso y los nombres no válidos', async () => {
  const sample = Array.from({ length: limit }, (_, i) => p('r' + i, 'A', 'Sede ' + i));
  const { after } = await simulate(fixture(), sample);
  assert.equal(after.areas.length, limit);
  await assert.rejects(simulate(after, [p()]), /Capacidad/);
  await assert.rejects(simulate(fixture(), [p('x', 'A', ' '.repeat(4))]));
  await assert.rejects(simulate(fixture(), [p('x', 'A', 'x'.repeat(121))]));
});
