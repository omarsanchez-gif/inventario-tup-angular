// MOD-071. Laboratorio privado sin destino remoto ni activación de activos.
import { check, digest, sha } from './core.mjs';
export const normalizarPlaca = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase();
const status = new Map([
  ['Utilizable', 'deployable'],
  ['Utilizable Asignados-', 'deployable'],
  ['No asignable', 'undeployable'],
  ['Pendiente', 'pending'],
]);
const index = (arr) => {
  const m = new Map(arr.map((x) => [x.id, x]));
  check(m.size === arr.length, 'Identidad duplicada');
  return m;
};
export function proyectar(rows, base, archivadas, source, decisiones = {}) {
  const territorio = new Map(decisiones.territory);
  const estados = new Map(decisiones.states);
  const nombres = new Set(decisiones.names);
  const catalogs = Object.fromEntries(
    ['campus', 'categorias', 'areas', 'modelos_activos', 'fabricantes', 'usuarios', 'activos'].map(
      (k) => [k, index(base[k])],
    ),
  );
  const used = new Set(
    [
      ...archivadas,
      ...base.activos.map((x) => x.placa),
      ...base.activos_placas.map((x) => x.placaClave),
    ].map(normalizarPlaca),
  );
  const seen = new Set();
  index(rows);
  for (const r of rows) {
    const k = normalizarPlaca(r.plate);
    if (r.status === 'Listo') check(k && !used.has(k) && !seen.has(k), 'Placa en disputa');
    if (seen.has(k) && rows.some((x) => x.status === 'Listo' && normalizarPlaca(x.plate) === k))
      throw Error('Placa en disputa');
    seen.add(k);
  }
  const assets = rows
    .filter((x) => x.status === 'Listo')
    .sort((a, b) => a.id - b.id)
    .map((x) => {
      check(
        !x.codes.some((k) =>
          [
            'PL',
            'PT',
            'NO',
            'MO',
            'RE',
            'TE',
            'AD',
            'CR',
            'ES',
            'AS',
            'FE',
            'NE',
            'PR',
            'EX',
          ].includes(k),
        ) &&
          (x.source.rtd_location_id ||
            (x.source.location_id &&
              territorio.get(x.source.location_id) === x.areaId &&
              x.physicalId === x.areaId &&
              (x.assignment !== 'ubicación' || x.holderId === x.areaId))) &&
          !x.source.deleted_at &&
          x.source.archived !== 1,
        'Retención de origen',
      );
      check(
        x.cents == null
          ? x.source.purchase_cost == null || x.source.purchase_cost === ''
          : Number.isSafeInteger(x.cents) &&
              x.cents >= 0 &&
              Math.round(Number(x.source.purchase_cost) * 100) === x.cents &&
              x.source.purchase_cost != null &&
              x.source.purchase_cost !== '',
        'Precio inconsistente',
      );
      const model = catalogs.modelos_activos.get(x.modelId),
        area = catalogs.areas.get(x.areaId),
        k = normalizarPlaca(x.plate);
      check(
        Number.isSafeInteger(x.id) &&
          x.id > 0 &&
          x.hash === digest(x.source) &&
          x.source.id === x.id &&
          x.source.asset_tag === x.plate &&
          x.source.serial === x.serial &&
          x.source.purchase_date === x.purchase &&
          (x.source.name === x.name ||
            (!x.source.name?.trim() && nombres.has(x.id) && x.name === model?.nombre)) &&
          x.name?.trim() &&
          /^tup\d{10}$/.test(k) &&
          status.get(x.proposed) === x.type &&
          (x.original === x.proposed ||
            (x.proposed === 'Utilizable' &&
              x.original &&
              estados.get(x.source.status_id) === x.original)),
        'Campos de origen',
      );
      check(
        area?.activo &&
          area.campusId === x.campusId &&
          catalogs.campus.get(x.campusId)?.activo &&
          model?.activo &&
          model.categoriaId === x.categoryId &&
          model.fabricanteId === x.brandId &&
          catalogs.categorias.get(x.categoryId)?.activo &&
          catalogs.fabricantes.get(x.brandId)?.activo,
        'Referencias incompletas',
      );
      check(
        x.assignment === 'persona'
          ? catalogs.usuarios.get(x.holderId)?.activo
          : x.assignment === 'ubicación'
            ? catalogs.areas.get(x.holderId)?.activo
            : x.assignment === 'sin asignación' && !x.holderId,
        'Destino no acreditado',
      );
      const id = sha('Snipe-IT TUP/assets/' + x.id);
      check(!catalogs.activos.has(id), 'ID ocupado');
      return {
        id,
        origen: x.id,
        huella: x.hash,
        placa: x.plate,
        placaClave: k,
        nombre: x.name,
        nombreClave: normalizarPlaca(x.name),
        numeroSerie: x.serial,
        modeloId: x.modelId,
        categoriaId: x.categoryId,
        campusId: x.campusId,
        areaId: x.areaId,
        estado: x.proposed,
        tipoEstado: x.type,
        notas: x.source.notes,
        precioCompra: x.cents == null ? null : x.cents / 100,
        fechaCompra: x.purchase,
        fechaRegistroOrigen: x.source.created_at,
        referenciaAsignacion: x.assignment,
        operativo: false,
      };
    });
  index(assets);
  const groups = [],
    counters = new Map();
  for (const k of ['campus', 'categorias'])
    for (const x of base[k]) {
      check(Number.isSafeInteger(x.cantidadActivos) && x.cantidadActivos >= 0, 'Contador');
      counters.set(k + '/' + x.id, x.cantidadActivos);
    }
  for (let i = 0; i < assets.length; i += 125) {
    const batch = assets.slice(i, i + 125),
      parents = new Map(),
      docs = {};
    for (const b of batch) {
      docs['activos/' + b.id] = b;
      docs['activos_placas/' + sha(b.placaClave)] = { activoId: b.id, placaClave: b.placaClave };
      for (const k of ['campus/' + b.campusId, 'categorias/' + b.categoriaId]) {
        const before = counters.get(k);
        if (!parents.has(k)) parents.set(k, { before, after: before });
        parents.get(k).after++;
        counters.set(k, before + 1);
      }
    }
    groups.push({ docs, parents: Object.fromEntries(parents) });
  }
  const body = { source, base: digest(base), groups };
  return { ...body, plan: digest(body) };
}
export function comprobarPlan({ plan, ...body }) {
  check(digest(body) === plan, 'Plan alterado');
}
export async function abrirLaboratorio() {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  check(
    /^127\.0\.0\.1:[1-9]\d{3,4}$/.test(host ?? '') &&
      Number(host.split(':')[1]) <= 65535 &&
      process.env.GCLOUD_PROJECT === 'demo-inventario-tup',
    'Solo emulador demo',
  );
  const { Firestore } = await import('@google-cloud/firestore');
  const db = new Firestore({ projectId: 'demo-inventario-tup', host, ssl: false });
  return {
    root: db.doc('laboratorios/activos48'),
    close: () => db.terminate(),
    tx: (f) => db.runTransaction(f),
  };
}
export async function paso(lab, plan, i, reverse = false, fallo = false) {
  comprobarPlan(plan);
  const group = plan.groups[i];
  check(group && Number.isInteger(i), 'Tramo inválido');
  const { root } = lab,
    entries = Object.entries(group.docs),
    parents = Object.entries(group.parents);
  return lab.tx(async (tx) => {
    const cursor = await tx.get(root);
    check(cursor.get('plan') === plan.plan, 'Corte distinto');
    const pos = cursor.get('siguiente');
    if (reverse ? pos <= i : pos > i) {
      const current = await tx.getAll(
        ...entries.map(([p]) => root.firestore.doc(root.path + '/' + p)),
      );
      current.forEach((s, n) =>
        check(
          reverse ? !s.exists : s.exists && digest(s.data()) === digest(entries[n][1]),
          'Contenido distinto al reanudar',
        ),
      );
      return 0;
    }
    check(pos === (reverse ? i + 1 : i), 'Fuera de secuencia');
    const parentDocs = await tx.getAll(
      ...parents.map(([p]) => root.firestore.doc(root.path + '/' + p)),
    );
    const refs = entries.map(([p]) => root.firestore.doc(root.path + '/' + p));
    if (reverse) {
      const prior = await tx.getAll(...refs);
      prior.forEach((s, n) =>
        check(s.exists && digest(s.data()) === digest(entries[n][1]), 'Cambio posterior'),
      );
    }
    parents.forEach(([, p], n) => {
      let doc = parentDocs[n];
      check(doc.get('cantidadActivos') === (reverse ? p.after : p.before), 'Contador modificado');
      tx.update(doc.ref, { cantidadActivos: reverse ? p.before : p.after });
    });
    entries.forEach(([, v], n) => (reverse ? tx.delete(refs[n]) : tx.create(refs[n], v)));
    tx.update(root, { siguiente: reverse ? i : i + 1 });
    if (fallo) throw Error('Interrupción ensayada');
    return entries.length / 2;
  });
}
const normalize = (v) =>
  String(v ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
// Proyección local del expediente. Nunca proporciona acceso a la aplicación.
export function buscador(filas) {
  const stamped = filas
    .map((x) => ({
      x,
      text: normalize(
        [
          x.plate,
          x.serial,
          x.name,
          x.brand,
          x.model,
          x.number,
          x.proposed,
          x.category,
          x.area,
          x.campus,
          x.original,
        ].join(' '),
      ),
    }))
    .sort((a, b) => a.x.plate.localeCompare(b.x.plate) || a.x.id - b.x.id);
  return (user, q = '', filters = {}) => {
    check(user?.activo && user.ver, 'Acceso denegado');
    const words = normalize(q).split(/\s+/),
      areas = new Set(user.areas);
    const hits = stamped
      .filter(
        ({ x, text }) =>
          x.status === 'Listo' &&
          !!x.areaId &&
          (user.admin || areas.has(x.areaId)) &&
          Object.entries(filters).every(([k, v]) => x[k] === v) &&
          words.every((t) => text.includes(t)),
      )
      .map((r) => r.x);
    return { total: hits.length, page: (n) => hits.slice(n * 10, n * 10 + 10) };
  };
}
