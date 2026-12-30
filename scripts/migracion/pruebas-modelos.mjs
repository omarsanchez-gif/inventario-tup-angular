import assert from 'node:assert/strict';
import test from 'node:test';
import { identity, modelDraft, simulateModels, projectModels } from './modelos.mjs';
const ref = (id) => ({ id, nombre: id, activo: true });
const clean = () => ({
  categorias: [ref('c'), ref('otro')],
  fabricantes: [ref('f'), ref('otro')],
  modelos_activos: [],
  modelos_activos_claves: [],
});
const row = (source = 1, changes = {}) => ({
  source,
  input: {
    nombre: '  Cámara   A ',
    modeloNo: '  00Á ',
    notas: '  Uno\nDos  ',
    categoriaId: 'c',
    fabricanteId: 'f',
    ...changes,
  },
});
async function baseline() {
  const initial = clean();
  const first = await simulateModels([row()], initial);
  return { projected: projectModels(initial, first.proposals), previous: first.proposals };
}
test('simulación pura, sin transporte, repetible, incluso con identificadores reservados', async () => {
  const state = clean();
  const first = await simulateModels([row()], state);
  assert.deepEqual(state, clean());
  assert.equal(first.proposals.length, 1);
  const [p] = first.proposals;
  assert.equal(p.draft.nombre, 'Cámara A');
  assert.equal(p.draft.modeloNo, '00Á');
  assert.equal(p.draft.notas, 'Uno\nDos');
  assert.equal(p.key.valorNormalizado, '00a');
  const second = await simulateModels(
    [row()],
    projectModels(state, first.proposals),
    first.proposals,
  );
  assert.deepEqual([second.links.length, second.proposals.length, second.review.length], [1, 0, 0]);
});
for (const [name, changes] of Object.entries({
  número: { modeloNo: 'nueva' },
  nombre: { nombre: 'otro nombre' },
  categoría: { categoriaId: 'otro' },
  fabricante: { fabricanteId: 'otro' },
  notas: { notas: null },
}))
  test('frena deriva de ' + name + ' contra el mapa anterior', async () => {
    const { projected, previous } = await baseline();
    await assert.rejects(simulateModels([row(1, changes)], projected, previous), /Deriva/);
  });
for (const collection of ['categorias', 'fabricantes'])
  test('rechaza padre inactivo o de prueba en ' + collection, async () => {
    const s = clean();
    s[collection][0].activo = false;
    await assert.rejects(simulateModels([row()], s), /Referencia/);
    s[collection][0] = { ...ref('f'), id: s[collection][0].id, nombre: 'Registro PRUEBA' };
    await assert.rejects(simulateModels([row()], s), /Referencia/);
  });
test('sin fabricar referencias y sin aceptar adjuntos o campos adicionales', async () => {
  await assert.rejects(
    simulateModels([row(1, { fabricanteId: 'ausente' })], clean()),
    /Referencia/,
  );
  await assert.rejects(simulateModels([row(1, { fabricanteId: null })], clean()));
  await assert.rejects(simulateModels([row(1, { imagen: null })], clean()));
  await assert.rejects(simulateModels([row(1, { nombre: '   ' })], clean()));
});
test('opción institucional explícita, distinta de un fabricante desconocido', async () => {
  const s = clean();
  s.fabricantes.push({ ...ref('na'), nombre: 'No especificado' });
  const r = await simulateModels(
    [row(1, { fabricanteId: 'na' }), { ...row(2), hold: 'Pendiente' }],
    s,
  );
  assert.deepEqual(
    r.proposals.map((x) => x.source),
    [1],
  );
  assert.equal(r.review.length, 1);
});
for (const [key, n] of [
  ['nombre', 120],
  ['modeloNo', 120],
  ['notas', 1000],
])
  test('respeta sin truncar el máximo de ' + key, async () => {
    const value = 'ú'.repeat(n);
    assert.equal((await modelDraft(row(1, { [key]: value }).input))[key], value);
    await assert.rejects(modelDraft(row(1, { [key]: value + 'A' }).input), (e) =>
      e.functionalCode.endsWith('too-long'),
    );
  });
test('con número excluye nombre y categoría de la clave y no fusiona duplicados', async () => {
  const r = await simulateModels(
    [
      row(),
      row(2, { modeloNo: '00a', nombre: 'Otra', categoriaId: 'otro' }),
      row(3, { fabricanteId: 'otro' }),
    ],
    clean(),
  );
  assert.deepEqual(
    r.proposals.map((x) => x.source),
    [3],
  );
  assert.equal(r.unique, 2);
  assert.equal(r.review.length, 2);
});
test('sin número normaliza el nombre y distingue el tipo de identidad', async () => {
  const a = await modelDraft(row(1, { modeloNo: ' ' }).input);
  assert.equal(a.modeloNo, null);
  assert.equal(identity(a).tipo, 'nombre');
  const result = await simulateModels(
    [
      row(1, { modeloNo: null }),
      row(2, { modeloNo: '', nombre: 'CAMARA a', categoriaId: 'otro' }),
      row(3, { modeloNo: 'camara a' }),
    ],
    clean(),
  );
  assert.equal(result.review.length, 2);
  assert.equal(result.proposals.length, 1);
});
test('rechaza reserva huérfana, robada, normalización inconsistente o ID repetido', async () => {
  const { projected } = await baseline();
  const r = projected.modelos_activos_claves[0];
  await assert.rejects(simulateModels([row(), row()], clean()), /repetido/);
  await assert.rejects(simulateModels([row()], { ...projected, modelos_activos: [] }), /Reserva/);
  await assert.rejects(
    simulateModels([row()], { ...projected, modelos_activos_claves: [{ ...r, modeloId: 'otro' }] }),
    /Reserva/,
  );
  projected.modelos_activos[0].nombre = 'Cambiado';
  await assert.rejects(simulateModels([row()], projected), /Normalización/);
});
test('una reserva diferente o inactiva impide el vínculo automático', async () => {
  const { projected } = await baseline();
  const x = await simulateModels([row(2, { nombre: 'Otro' })], projected);
  assert.equal(x.review.length, 1);
  assert.equal(x.links.length, 0);
  projected.modelos_activos[0].activo = false;
  const y = await simulateModels([row()], projected);
  assert.equal(y.review.length, 1);
  assert.equal(y.proposals.length, 0);
});
test('no vincula una ficha de ensayo aun con la misma identidad', async () => {
  const rows = [row(1, { nombre: 'Control PRUEBA' })],
    state = clean();
  const r = await simulateModels(rows, state);
  const other = await simulateModels(rows, projectModels(state, r.proposals));
  assert.equal(other.review.length, 1);
  assert.equal(other.links.length, 0);
});

import { modelBlocks, classifyModelBlock, resumeIndex } from './bloques-modelos.mjs';
import { digest } from './core.mjs';

async function pairs(n = 1) {
  const rows = Array.from({ length: n }, (_, i) => row(i + 1, { modeloNo: 'X-' + i }));
  const { proposals } = await simulateModels(rows, clean());
  return proposals.map((p) => ({
    unidad: p.source,
    idPropuesto: p.id,
    datos: { ...p.draft, activo: true },
    reserva: { ...p.key, modeloId: p.id },
  }));
}
test('bloques de cien parejas como máximo y último bloque parcial', async () => {
  const source = await pairs(101);
  const blocks = await modelBlocks(source, clean());
  assert.deepEqual(
    blocks.map(({ body: b }) => [b.offset, b.entries.length]),
    [
      [0, 100],
      [100, 1],
    ],
  );
  assert.deepEqual(
    blocks.flatMap((x) => x.body.entries),
    source,
  );
});
test('rechaza una reserva adulterada, un ID cambiado y datos adicionales', async () => {
  const [x] = await pairs();
  for (const diff of [
    { reserva: { ...x.reserva, modeloId: 'otro' } },
    { idPropuesto: 'ajeno' },
    { datos: { ...x.datos, otra: true } },
  ]) {
    await assert.rejects(modelBlocks([{ ...x, ...diff }], clean()), /Diferencia/);
  }
});
test('no inicia una creación sobre una coincidencia ni acepta una lista vacía', async () => {
  const source = await pairs();
  const first = await simulateModels([row(1, { modeloNo: 'X-0' })], clean());
  await assert.rejects(
    modelBlocks(source, projectModels(clean(), first.proposals)),
    /coincidencias/,
  );
  await assert.rejects(modelBlocks([], clean()), /vacío/);
});
test('solo admite los dos saldos exactos y detiene una pareja incompleta', () => {
  const plan = {
    body: { entries: [{}], offset: 100, before: digest([]), after: digest(['m', 'k']) },
  };
  assert.equal(classifyModelBlock(plan, []).confirmed, 100);
  assert.equal(classifyModelBlock(plan, ['m', 'k']).confirmed, 101);
  for (const v of [['m'], ['k'], ['m', 'k', 'otro']])
    assert.throws(() => classifyModelBlock(plan, v), /parcial/);
});
test('reanudar requiere el prefijo consecutivo de recibos de las mismas unidades y versiones para cada pareja', async () => {
  const blocks = await modelBlocks(await pairs(), clean());
  const r = {
    index: 0,
    offset: 0,
    count: 1,
    units: digest(blocks[0].body.entries),
    versions: ['v1', 'v2'],
  };
  assert.equal(resumeIndex(blocks, [r]), 1);
  for (const diff of [
    { versions: ['v1'] },
    { index: 1 },
    { count: 2 },
    { units: 'otro' },
    { versions: ['v1', ''] },
  ])
    assert.throws(() => resumeIndex(blocks, [{ ...r, ...diff }]), /Confirmación/);
  assert.throws(() => resumeIndex(blocks, [r, r]), /Exceso/);
});
