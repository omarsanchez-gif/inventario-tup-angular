import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conciliar, laboratorio } from './usuarios.mjs';
const fila = (id) => ({
  id,
  nombre: 'Laboratorio ' + id,
  correo: 'fixture' + id + '@tecplayacar.edu.mx',
});
const previa = () => [
  {
    ...fila(1),
    uid: 'uid-simulada',
    areaIds: ['a'],
    rol: 'usuario',
    activo: false,
    permisos: { categorias: ['ver'] },
  },
];
const alta = (n) => ({ ...fila(n), origen: n, grupo: 'propuesta' });
const lote = [alta(2), alta(3)];

test('Cotejo por correo corroborado y sin concesión por nombre', () => {
  const p = previa();
  assert.equal(conciliar([{ ...fila(1), correo: fila(1).correo.toUpperCase() }], p)[0].destino, 1);
  for (const x of [
    { ...fila(1), correo: fila(2).correo },
    { ...fila(2), correo: fila(1).correo },
  ]) {
    const item = conciliar([x], p)[0];
    assert.equal(item.destino, null);
    assert.equal(item.grupo, 'duplicado');
  }
});
test('Conflictos de identificador y empleado bloquean el alta', () => {
  for (const p of [
    { ...fila(1), snipeId: 2 },
    { ...fila(1), numeroEmpleado: '77' },
  ])
    assert.equal(conciliar([{ ...fila(2), empleado: '77' }], [p])[0].grupo, 'duplicado');
});
test('Correo reutilizado, prueba y alias histórico nunca vinculan a dos titulares', () => {
  const [vieja, actual, prueba] = conciliar(
    [
      { ...fila(1), historico: true },
      { ...fila(1), id: 2 },
      { ...fila(4), prueba: true },
    ],
    previa(),
  );
  assert.deepEqual([vieja.grupo, actual.grupo, prueba.grupo], ['historia', 'duplicado', 'prueba']);
  for (const x of [vieja, actual, prueba]) assert.equal(x.destino, null);
});
test('Falta de acceso anterior no decide el estado laboral', () => {
  const items = conciliar(
    [
      { ...fila(2), activated: false },
      { ...fila(3), revisar: true },
      { ...fila(4), correo: 'otro@example.org' },
    ],
    previa(),
  );
  assert.deepEqual(
    items.map((x) => x.grupo),
    ['propuesta', 'identidad', 'correo'],
  );
});
test('Solo proyectar lecturas propias sin heredar credenciales ni coberturas', () => {
  const lab = laboratorio(previa(), [
    { ...alta(8), rol: 'admin', areaIds: ['a'], uid: 'no', secreto: 'no', permisos: {} },
  ]);
  lab.avanzar(lab.corte());
  const [x] = lab.corte().altas;
  assert.equal(x.uid, null);
  assert.equal(x.destino, null);
  assert.equal(x.rol, 'usuario');
  assert.equal(x.secreto, undefined);
  assert.deepEqual(x.areaIds, []);
  assert.deepEqual(x.permisos, { misResponsivas: ['ver'], misMantenimientos: ['ver'] });
});
test('Se bloquean colisiones de correo, ID, UID, filas históricas y capacidad', () => {
  for (const rows of [
    [alta(1)],
    [alta(2), { ...alta(2), origen: 3 }],
    [alta(2), { ...alta(3), origen: 2 }],
    [{ ...alta(2), grupo: 'historia' }],
    Array.from({ length: 500 }, (_, i) => alta(i + 2)),
  ])
    assert.throws(() => laboratorio(previa(), rows));
  assert.throws(() => laboratorio([...previa(), { ...fila(9), uid: 'uid-simulada' }], lote));
});
test('Competencia, reanudación, repetición y retorno mantienen el perfil previo', () => {
  const p = previa(),
    lab = laboratorio(p, lote),
    c = lab.corte();
  assert.equal(lab.avanzar(c, 1), 1);
  assert.throws(() => lab.avanzar(c));
  const next = laboratorio(p, lote);
  next.recuperar(lab.corte());
  assert.equal(next.avanzar(next.corte()), 1);
  assert.equal(next.avanzar(next.corte()), 0);
  assert.equal(next.saldo().total, 3);
  assert.ok(next.revertir(next.corte()));
  assert.equal(next.saldo().total, 1);
  assert.deepEqual(p, previa());
});
test('Sin retorno sobre cambios posteriores ni recuperación de un corte alterado', () => {
  const p = previa(),
    lab = laboratorio(p, lote);
  lab.avanzar(lab.corte());
  const c = lab.corte();
  c.altas[0].rol = 'admin';
  assert.throws(() => laboratorio(p, lote).recuperar(c));
  assert.throws(() => lab.revertir(c));
  const correcto = lab.corte();
  p[0].activo = true;
  assert.throws(() => lab.revertir(correcto));
});
