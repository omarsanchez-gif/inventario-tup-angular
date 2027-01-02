import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digest } from './core.mjs';
import {
  proyectar,
  buscador,
  normalizarPlaca,
  comprobarPlan,
  abrirLaboratorio,
} from './activos-local.mjs';
const a = { id: 'a', activo: true, campusId: 'c' },
  base = {
    campus: [{ id: 'c', activo: true, cantidadActivos: 2 }],
    categorias: [{ id: 'k', activo: true, cantidadActivos: 2 }],
    areas: [a],
    modelos_activos: [{ id: 'm', activo: true, categoriaId: 'k', fabricanteId: 'f' }],
    fabricantes: [{ id: 'f', activo: true }],
    usuarios: [],
    activos: [],
    activos_placas: [],
  };
function fila(i) {
  const plate = 'TUP' + String(i).padStart(10, '0'),
    name = 'Artículo ' + i,
    source = {
      id: i,
      name,
      asset_tag: plate,
      serial: 'EJEMPLO',
      rtd_location_id: 3,
      purchase_cost: i === 1 ? '0.00' : null,
      purchase_date: null,
      notes: null,
      created_at: null,
    };
  return {
    id: i,
    source,
    hash: digest(source),
    plate,
    serial: source.serial,
    name,
    areaId: 'a',
    campusId: 'c',
    brandId: 'f',
    categoryId: 'k',
    modelId: 'm',
    brand: 'Marca sintética',
    assignment: 'sin asignación',
    original: 'Utilizable',
    proposed: 'Utilizable',
    type: 'deployable',
    status: 'Listo',
    cents: i === 1 ? 0 : null,
    purchase: null,
    codes: [],
  };
}
const plan = (xs, d = base, old = []) => proyectar(xs, d, old, 'corte');
test('Placa NFKC, ceros, conflictos entre vistas y contra el destino', () => {
  const x = fila(1);
  assert.equal(normalizarPlaca('  ＴuＰ００1  '), 'tup001');
  assert.throws(() => plan([x], base, [' ' + x.plate.toLowerCase() + ' ']));
  assert.throws(() => plan([x, { ...fila(2), plate: x.plate, status: 'Corregir' }]));
  assert.throws(() => plan([x], { ...base, activos_placas: [{ placaClave: x.plate }] }));
});
test('Identidad y huella estables, precio cero distinto de nulo y sin entrega', () => {
  let a = plan([fila(1), fila(2)]),
    b = plan([fila(2), fila(1)]);
  assert.deepEqual(a, b);
  let data = Object.values(a.groups[0].docs).filter((x) => x.origen);
  assert.deepEqual(
    data.map((x) => x.precioCompra),
    [0, null],
  );
  assert(data.every((x) => !x.operativo && !x.custodiaId));
  assert.throws(() => plan([{ ...fila(2), cents: 0 }]));
});
test('No se usan modelos desactivados, áreas o destinos sin acreditar', () => {
  for (let patch of [
    { areaId: 'otra' },
    { categoryId: 'otra' },
    { campusId: 'otra' },
    { modelId: null },
    { assignment: 'persona' },
    { assignment: 'ubicación' },
    { codes: ['TE'] },
    { codes: ['ES'] },
    { serial: 'CAMBIO' },
  ])
    assert.throws(() => plan([{ ...fila(1), ...patch }]));
  assert.throws(() =>
    plan([fila(1)], { ...base, modelos_activos: [{ ...base.modelos_activos[0], activo: false }] }),
  );
});
test('Bloques, contadores independientes, huella y exclusiones', () => {
  let p = plan([
    ...Array.from({ length: 126 }, (_, i) => fila(i + 1)),
    { ...fila(129), status: 'Corregir' },
  ]);
  assert.equal(p.groups.length, 2);
  assert.equal(p.groups[1].parents['campus/c'].after, 128);
  assert.equal(p.groups[0].parents['categorias/k'].after, 127);
  comprobarPlan(p);
  p.groups.pop();
  assert.throws(() => comprobarPlan(p));
});
test('La consulta privada cruza páginas antes de limitar y no amplía el alcance', () => {
  const find = buscador([
      ...Array.from({ length: 512 }, (_, i) => fila(i + 1)),
      { ...fila(513), status: 'Decidir' },
      { ...fila(514), areaId: 'b' },
    ]),
    u = { activo: true, ver: true, areas: ['a'] };
  assert.equal(find(u, 'ARTICULO 512').total, 1);
  assert.equal(find(u, 'EJEMPLO sintetica').page(51).length, 2);
  assert.equal(find(u, '514').total, 0);
  assert.equal(find({ ...u, areas: [] }).total, 0);
  assert.throws(() => find({ ...u, ver: false }));
});
test('La conexión rechaza un destino distinto al emulador', async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  try {
    process.env.FIRESTORE_EMULATOR_HOST = '192.0.2.1:8080';
    await assert.rejects(abrirLaboratorio(), /Solo emulador/);
  } finally {
    if (host === undefined) delete process.env.FIRESTORE_EMULATOR_HOST;
    else process.env.FIRESTORE_EMULATOR_HOST = host;
  }
});

test('MOD-072 solo aplica equivalencias acreditadas por origen, área y modelo', () => {
  const x = fila(1);
  Object.assign(x.source, { location_id: 4, rtd_location_id: null, status_id: 9, name: null });
  Object.assign(x, {
    hash: digest(x.source),
    physicalId: 'a',
    original: 'Etiqueta especial',
    name: 'Modelo',
  });
  const d = { ...base, modelos_activos: [{ ...base.modelos_activos[0], nombre: 'Modelo' }] };
  const rules = { states: [[9, x.original]], names: [1], territory: [[4, 'a']] };
  const run = (opts) => proyectar([x], d, [], 'corte', opts);
  for (const key of Object.keys(rules)) assert.throws(() => run({ ...rules, [key]: [] }));
  assert.equal(run(rules).groups.length, 1);
  x.name = 'Inventado';
  assert.throws(() => run(rules));
});

import {
  control,
  faltantes,
  marcas,
  revision,
  transition,
  reconcile,
} from './activos-revision.mjs';
test('Marcas ausentes, concurrencia, repetición y datos inconsistentes', () => {
  const rev = '2027-01-02T13:32:00.000Z',
    areas = [
      { id: 'a', rev },
      { id: 'b', rev, revisionBusquedaActivos: rev },
    ];
  const changes = marcas('demo', areas);
  assert.deepEqual(changes, [
    {
      transform: {
        document: 'demo/areas/a',
        fieldTransforms: [
          { fieldPath: 'revisionBusquedaActivos', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      currentDocument: { updateTime: rev },
    },
  ]);
  assert.deepEqual(faltantes(areas.map((a) => ({ ...a, revisionBusquedaActivos: rev }))), []);
  for (const value of [false, null, 'incorrecta'])
    assert.throws(() => faltantes([{ id: 'a', rev, revisionBusquedaActivos: value }]));
  assert.throws(() => faltantes([areas[0], areas[0]]));
});
test('Revisión aislada, reanudación, alteración posterior, saldos y retorno inverso', () => {
  const p = revision(plan(Array.from({ length: 126 }, (_, i) => fila(i + 1))), base),
    state = structuredClone(p.start);
  assert.equal(p.units.length, 2);
  assert.throws(() => transition(p.units[1], state));
  for (const unit of p.units) {
    assert(Object.keys(unit.add).every((k) => k.startsWith(control + '/')));
    const next = transition(unit, state);
    const key = Object.keys(next.create)[0];
    assert.throws(() => transition(unit, { ...state, [key]: next.create[key] }));
    Object.assign(state, next.create, next.update);
    assert.equal(transition(unit, state), null);
    assert.throws(() => transition(unit, { ...state, [key]: {} }, true));
  }
  assert.deepEqual(reconcile(p, state), { altas: 0, modificaciones: 0, verificado: false });
  assert.throws(() => reconcile(p, { ...state, adicional: {} }));
  for (const unit of p.units.slice().reverse()) {
    const next = transition(unit, state, true);
    for (const key of next.remove) delete state[key];
    Object.assign(state, next.update);
    assert.equal(transition(unit, state, true), null);
  }
  assert.deepEqual(state, p.start);
});
