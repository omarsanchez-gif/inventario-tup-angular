// MOD-073 · Adaptador de la proyección aprobada. Sin credenciales ni transporte remoto.
import { comprobarPlan } from './activos-local.mjs';
import { check, digest, sha } from './core.mjs';

export const control = 'revision_inventario/activos';
const marca = 'revisionBusquedaActivos';
const rutas = {
  activos: 'fichas',
  activos_placas: 'reservas',
  campus: 'saldosCampus',
  categorias: 'saldosCategorias',
};
function ruta(key) {
  const [group, id, ...extra] = key.split('/');
  check(
    Object.hasOwn(rutas, group) && id && !extra.length && !['.', '..'].includes(id),
    'Ruta inválida',
  );
  return control + '/' + rutas[group] + '/' + id;
}
export function faltantes(areas) {
  check(new Set(areas.map((a) => a.id)).size === areas.length, 'Área duplicada');
  return areas
    .filter((a) => {
      check(a.rev && a.id && !a.id.includes('/'), 'Área inválida');
      if (!Object.hasOwn(a, marca)) return true;
      check(
        typeof a[marca] === 'string' &&
          /^\d{4}-\d\d-\d\dT/.test(a[marca]) &&
          Number.isFinite(Date.parse(a[marca])),
        'Marca inválida',
      );
      return false;
    })
    .map(({ id, rev }) => ({ id, rev }));
}
export function marcas(base, areas) {
  return faltantes(areas).map(({ id, rev }) => ({
    transform: {
      document: base + '/areas/' + id,
      fieldTransforms: [{ fieldPath: marca, setToServerValue: 'REQUEST_TIME' }],
    },
    currentDocument: { updateTime: rev },
  }));
}
export function revision(plan, base) {
  comprobarPlan(plan);
  const initial = {},
    current = {},
    seen = new Set(),
    tracks = new Set();
  for (const collection of ['campus', 'categorias']) {
    for (const doc of base[collection]) {
      const k = ruta(collection + '/' + doc.id);
      check(
        !initial[k] && Number.isSafeInteger(doc.cantidadActivos) && doc.cantidadActivos >= 0,
        'Saldo base',
      );
      current[k] = initial[k] = { cantidadActivos: doc.cantidadActivos };
    }
  }
  const state = (n) => ({ plan: plan.plan, siguiente: n, estado: 'cargando' });
  const units = plan.groups.map(({ docs, parents }, i) => {
    const add = {},
      before = { [control]: state(i) },
      after = { [control]: state(i + 1) },
      deltas = {};
    const assets = Object.entries(docs).filter(([k]) => k.startsWith('activos/'));
    check(
      assets.length >= 1 && assets.length <= 125 && assets.length * 2 === Object.keys(docs).length,
      'Volumen',
    );
    for (const [path, a] of assets) {
      const key = 'activos_placas/' + sha(a.placaClave);
      check(
        a.operativo === false &&
          path === 'activos/' + sha('Snipe-IT TUP/assets/' + a.origen) &&
          path === 'activos/' + a.id &&
          !tracks.has(a.origen) &&
          !seen.has(key) &&
          docs[key]?.activoId === a.id &&
          docs[key].placaClave === a.placaClave,
        'Identidad o reserva',
      );
      tracks.add(a.origen);
      seen.add(key);
      add[ruta(path)] = a;
      add[ruta(key)] = docs[key];
      for (const k of ['campus/' + a.campusId, 'categorias/' + a.categoriaId])
        deltas[k] = (deltas[k] ?? 0) + 1;
    }
    check(Object.keys(deltas).length === Object.keys(parents).length, 'Padres');
    for (const [k, delta] of Object.entries(deltas)) {
      const path = ruta(k),
        count = current[path]?.cantidadActivos;
      check(
        parents[k]?.before === count && parents[k]?.after === count + delta,
        'Saldo inconsistente',
      );
      before[path] = current[path];
      after[path] = current[path] = { cantidadActivos: count + delta };
    }
    return { add, before, after };
  });
  check(units.length > 0, 'Lote vacío');
  const start = { ...initial, [control]: state(0) };
  const end = { ...current, [control]: state(units.length) };
  return {
    start,
    units,
    end,
    verified: { ...end, [control]: { ...state(units.length), estado: 'verificado' } },
  };
}
const equal = (a, b) => a !== undefined && digest(a) === digest(b);
export function transition(unit, actual, reverse = false) {
  const { before, after, add } = unit;
  const matches = (values) =>
    Object.entries(values).every(([key, value]) => equal(actual[key], value));
  const empty = Object.keys(add).every((k) => !Object.hasOwn(actual, k));
  const prior = matches(before) && empty;
  const done = matches(after) && matches(add);
  check(prior || done, 'Divergencia, unidad parcial o fuera de secuencia');
  if (reverse ? prior : done) return null;
  return reverse
    ? { create: {}, remove: Object.keys(add), update: before }
    : { create: add, remove: [], update: after };
}
export function reconcile(projection, snapshot) {
  const expected = { ...projection.end };
  const sealed = snapshot[control]?.estado === 'verificado';
  if (sealed) expected[control] = projection.verified[control];
  for (const unit of projection.units) Object.assign(expected, unit.add);
  check(digest(snapshot) === digest(expected), 'Lectura independiente diferente');
  return { altas: 0, modificaciones: 0, verificado: sealed };
}
