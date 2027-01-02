// Constructor puro. Sin transporte, secretos, borrado ni acceso a Authentication.
import { check, digest } from './core.mjs';
import { correo } from './usuarios.mjs';

const personales = ['misResponsivas', 'misMantenimientos'];
const modulos = [
  'activos',
  'areas',
  'campus',
  'categorias',
  'fabricantes',
  'mantenimientos',
  'modelosActivos',
  'responsivas',
  ...personales,
];
const ver = () => ({ arrayValue: { values: [{ stringValue: 'ver' }] } });
const texto = (stringValue) => ({ stringValue });
const id = (doc) => doc.name.split('/').at(-1);
const comunes = (doc) => ({ id: id(doc), revision: doc.updateTime, huella: digest(doc.fields) });
const ordenar = (items) => [...items].sort((a, b) => a.id.localeCompare(b.id));
const corte = (docs) => ordenar(docs.map(comunes));

export function camposAlta({ nombre, correo: mail }) {
  check(
    typeof nombre === 'string' &&
      nombre.trim() === nombre &&
      nombre.length > 0 &&
      nombre.length <= 150,
    'Nombre no admisible',
  );
  check(
    typeof mail === 'string' &&
      mail === correo(mail) &&
      /^[^\s@]+@tecplayacar\.edu\.mx$/u.test(mail),
    'Correo no institucional',
  );
  const fields = Object.fromEntries(
    modulos.map((m) => [m, personales.includes(m) ? ver() : { arrayValue: {} }]),
  );
  return {
    nombre: texto(nombre),
    correo: texto(mail),
    activo: { booleanValue: true },
    rol: texto('usuario'),
    uid: { nullValue: null },
    ultimoAcceso: { nullValue: null },
    permisos: { mapValue: { fields } },
  };
}

export function lecturas(fields) {
  check(
    fields.activo?.booleanValue === true && fields.rol?.stringValue === 'usuario',
    'Perfil incompatible',
  );
  const map = fields.permisos?.mapValue?.fields;
  check(
    map &&
      personales.every(
        (k) => !(k in map) || (map[k].arrayValue && !map[k].arrayValue.values?.length),
      ),
    'Lecturas distintas del corte',
  );
  return {
    ...fields,
    permisos: {
      mapValue: { fields: { ...map, ...Object.fromEntries(personales.map((k) => [k, ver()])) } },
    },
  };
}
export function prepararUsuarios(docs, entradas, regularizar) {
  const keys = new Set(),
    mails = new Set(),
    uids = new Set(),
    origenes = new Set();
  const reservar = (key, mail) => {
    check(/^[A-Za-z0-9_-]{1,128}$/.test(key) && !keys.has(key), 'Identificador incompatible');
    check(mail && !mails.has(correo(mail)), 'Correo ocupado');
    keys.add(key);
    mails.add(correo(mail));
  };
  check(docs.length + entradas.length <= 500, 'Directorio excedido');
  for (const doc of docs) {
    reservar(id(doc), doc.fields.correo?.stringValue);
    const uid = doc.fields.uid?.stringValue;
    if (uid) {
      check(!uids.has(uid), 'UID duplicado');
      uids.add(uid);
    }
  }
  check(new Set(regularizar).size === regularizar.length, 'Revisión de permisos duplicada');
  const ajustes = regularizar.map((key) => {
    const doc = docs.find((v) => id(v) === key);
    check(doc, 'Persona protegida inexistente');
    return { id: key, despues: digest(lecturas(doc.fields)) };
  });
  const altas = entradas.map((x) => {
    check(
      Object.keys(x).sort().join(',') === 'correo,id,nombre,origen' &&
        Number.isSafeInteger(x.origen) &&
        x.origen > 0 &&
        !origenes.has(x.origen),
      'Fila inválida',
    );
    origenes.add(x.origen);
    reservar(x.id, x.correo);
    camposAlta(x);
    return { ...x };
  });
  return { previos: corte(docs), altas, ajustes };
}

export function clasificarUsuarios({ body }, docs) {
  const { previos, altas, ajustes } = body;
  const byId = new Map(docs.map((doc) => [id(doc), doc]));
  const saldo = { total: docs.length, huella: digest(corte(docs)) };
  if (saldo.huella === digest(previos)) return { ...saldo, state: 'before' };
  const fail = { ...saldo, state: 'conflict' };
  if (docs.length !== previos.length + altas.length || docs.length !== byId.size) return fail;
  for (const prior of previos) {
    const doc = byId.get(prior.id),
      changes = ajustes.find((a) => a.id === prior.id);
    if (
      !doc ||
      digest(doc.fields) !== (changes?.despues ?? prior.huella) ||
      (!changes && doc.updateTime !== prior.revision)
    )
      return fail;
  }
  for (const row of altas) {
    const doc = byId.get(row.id);
    if (!doc) return fail;
    const { fechaCreacion, ...data } = doc.fields;
    if (
      !fechaCreacion?.timestampValue ||
      !Number.isFinite(Date.parse(fechaCreacion.timestampValue)) ||
      digest(data) !== digest(camposAlta(row))
    )
      return fail;
  }
  return { ...saldo, state: 'after' };
}

export function escriturasUsuarios(plan, docs, base) {
  check(
    [
      'projects/demo-inventario-tup/databases/(default)/documents',
      'projects/inventario-stg/databases/(default)/documents',
    ].includes(base),
    'Proyecto inesperado',
  );
  const { body } = plan;
  check(
    clasificarUsuarios(plan, docs).state === 'before' &&
      docs.every((doc) => doc.name === base + '/usuarios/' + id(doc)),
    'Corte distinto',
  );
  const checked = prepararUsuarios(
    docs,
    body.altas,
    body.ajustes.map((a) => a.id),
  );
  check(digest(checked) === digest(body), 'Plan de perfiles alterado');
  const create = body.altas.map((row) => ({
    update: { name: base + '/usuarios/' + row.id, fields: camposAlta(row) },
    updateTransforms: [{ fieldPath: 'fechaCreacion', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  }));
  const patch = body.ajustes.map((x) => ({
    update: {
      name: base + '/usuarios/' + x.id,
      fields: {
        permisos: { mapValue: { fields: Object.fromEntries(personales.map((k) => [k, ver()])) } },
      },
    },
    updateMask: { fieldPaths: personales.map((k) => 'permisos.' + k) },
    currentDocument: { updateTime: body.previos.find((v) => v.id === x.id).revision },
  }));
  return [...create, ...patch];
}
