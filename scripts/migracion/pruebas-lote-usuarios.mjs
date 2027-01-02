import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  prepararUsuarios,
  lecturas,
  camposAlta,
  clasificarUsuarios,
  escriturasUsuarios,
} from './lote-usuarios.mjs';
const base = 'projects/demo-inventario-tup/databases/(default)/documents';
const profile = (n) => ({
  origen: n,
  id: 'persona' + n,
  nombre: 'Persona ' + n,
  correo: 'persona' + n + '@tecplayacar.edu.mx',
});
const doc = (n) => ({
  name: base + '/usuarios/persona' + n,
  updateTime: '2026-12-01T00:00:00Z',
  fields: {
    ...camposAlta(profile(n)),
    uid: { stringValue: 'demo' + n },
    areaIds: { arrayValue: { values: [{ stringValue: 'zona' }] } },
    permisos: {
      mapValue: { fields: { areas: { arrayValue: { values: [{ stringValue: 'ver' }] } } } },
    },
  },
});
const docs = [doc(1), doc(2)];
const plan = { body: prepararUsuarios(docs, [profile(3)], ['persona1']) };

test('Reserva por correo, UID, ID interno y origen sin confiar en privilegios del lote', () => {
  for (const x of [
    { id: 'persona1' },
    { correo: profile(2).correo },
    { rol: 'admin' },
    { uid: 'no' },
    { correo: 'x@example.com' },
  ])
    assert.throws(() => prepararUsuarios(docs, [{ ...profile(3), ...x }], []));
  assert.throws(() => prepararUsuarios(docs, [profile(3), { ...profile(4), origen: 3 }], []));
  assert.throws(() =>
    prepararUsuarios(
      [doc(1), { ...doc(2), fields: { ...doc(2).fields, uid: doc(1).fields.uid } }],
      [],
      [],
    ),
  );
});
test('Alta y ajuste con precondiciones, sin tocar titular, áreas ni otros accesos', () => {
  const [create, update] = escriturasUsuarios(plan, docs, base);
  assert.deepEqual(create.currentDocument, { exists: false });
  assert.equal(create.update.fields.uid.nullValue, null);
  assert(!('areaIds' in create.update.fields));
  assert.equal(create.update.fields.rol.stringValue, 'usuario');
  assert.deepEqual(create.updateTransforms, [
    { fieldPath: 'fechaCreacion', setToServerValue: 'REQUEST_TIME' },
  ]);
  assert.deepEqual(update.currentDocument, { updateTime: docs[0].updateTime });
  assert.deepEqual(update.updateMask.fieldPaths.sort(), [
    'permisos.misMantenimientos',
    'permisos.misResponsivas',
  ]);
  assert.deepEqual(Object.keys(update.update.fields), ['permisos']);
  for (const k of ['uid', 'areaIds', 'rol'])
    assert.deepEqual(lecturas(docs[0].fields)[k], docs[0].fields[k]);
  assert.deepEqual(
    lecturas(docs[0].fields).permisos.mapValue.fields.areas,
    docs[0].fields.permisos.mapValue.fields.areas,
  );
});
test('Rechazo de perfil incompatible, corte vencido, alteración o proyecto ajeno', () => {
  for (const fields of [
    { activo: { booleanValue: false } },
    { rol: { stringValue: 'admin' } },
    { permisos: camposAlta(profile(3)).permisos },
  ])
    assert.throws(() => lecturas({ ...docs[0].fields, ...fields }));
  assert.throws(() => escriturasUsuarios(plan, docs, base.replace('demo-inventario-tup', 'otra')));
  assert.throws(() =>
    escriturasUsuarios(plan, [docs[0], { ...docs[1], updateTime: 'otro' }], base),
  );
  const other = structuredClone(plan);
  other.body.ajustes[0].despues = 'alterado';
  assert.throws(() => escriturasUsuarios(other, docs, base));
});
test('Saldo exacto para no repetir y bloqueo de estados parciales o cambiados', () => {
  const current = [
    { ...doc(1), fields: lecturas(doc(1).fields) },
    doc(2),
    {
      ...doc(3),
      fields: {
        ...camposAlta(profile(3)),
        fechaCreacion: { timestampValue: '2026-12-30T12:00:00Z' },
      },
    },
  ];
  assert.equal(clasificarUsuarios(plan, docs).state, 'before');
  assert.equal(clasificarUsuarios(plan, current).state, 'after');
  assert.equal(clasificarUsuarios(plan, current.slice(0, 2)).state, 'conflict');
  current[2].fields.uid = { stringValue: 'capturado' };
  assert.equal(clasificarUsuarios(plan, current).state, 'conflict');
});
