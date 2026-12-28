import {
  normalizeCategoryName as normalize,
  MAX_SUPPORTED_CATEGORIES as limit,
} from '../../functions/lib/admin-categories.js';
import { check, sha, digest } from './core.mjs';

const project = 'inventario-stg';
const safeId = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
export function fields(nombre, notas) {
  if (typeof notas === 'string') notas = notas.trim() || null;
  check(
    typeof nombre === 'string' &&
      nombre === nombre.trim().replace(/\s+/gu, ' ') &&
      nombre.length &&
      [...nombre].length <= 120 &&
      normalize(nombre),
    'Nombre inválido',
  );
  check(
    notas === null ||
      (typeof notas === 'string' && notas === notas.trim() && notas && [...notas].length <= 1000),
    'Notas inválidas',
  );
  return {
    nombre,
    nombreNormalizado: normalize(nombre),
    notas,
    activo: true,
    requiereResponsiva: false,
    cantidadActivos: 0,
  };
}

function protectedPair(snapshot) {
  const { categories, keys, protected: pc } = snapshot;
  check(categories.length === 2 && keys.length === 2, 'Saldo previo incorrecto');
  for (const c of categories) {
    const isPC = c.id === pc;
    check(
      safeId(c.id) &&
        c.activo === true &&
        c.nombreNormalizado === normalize(c.nombre) &&
        c.cantidadActivos === (isPC ? 6 : 0) &&
        (c.requiereResponsiva ?? false) === isPC,
      'Cambio en categoría protegida',
    );
    const k = keys.find((k) => k.categoriaId === c.id);
    check(
      k && k.id === sha(c.nombreNormalizado) && k.nombreNormalizado === c.nombreNormalizado,
      'Reserva inicial incorrecta',
    );
  }
  check(
    categories.some((c) => c.id === pc) && new Set(keys.map((k) => k.id)).size === 2,
    'Falta la categoría protegida',
  );
}

export function prepare(matrix, source, pin, rev) {
  const { version: v, table, destino: before } = matrix;
  check(matrix.huella === pin && digest(v) === pin, 'Propuesta original alterada');
  check(
    v.proyecto === project &&
      v.base === rev.base &&
      v.validator === rev.validator &&
      v.origen === source.before &&
      source.before === source.after,
    'Origen, destino o revisión distintos',
  );
  check(v.pc === before.protected && digest(before) === v.saldo, 'Saldo sin acreditar');
  protectedPair(before);
  const refs = new Map(source.categories.map((c) => [c.id, c]));
  const rows = new Map(table.map((c) => [c.id, c]));
  check(
    refs.size === 165 &&
      rows.size === 165 &&
      source.categories.length === 165 &&
      table.length === 165,
    'Balance de origen incorrecto',
  );
  const byId = new Map(v.altas.map((r) => [r.idOrigen, r]));
  const aliases = new Set(v.idsPropuestos),
    excluded = new Set(v.conservar);
  check(
    byId.size === 115 &&
      aliases.size === 5 &&
      excluded.size === 45 &&
      v.altas.length === 115 &&
      v.idsPropuestos.length === 5 &&
      v.conservar.length === 45,
    'Lote incompleto',
  );
  const entries = [],
    links = [],
    groups = [0, 0, 0];
  const names = new Set(before.categories.map((c) => c.nombreNormalizado));
  const pcName = before.categories.find((c) => c.id === v.pc).nombre;
  for (const s of source.categories) {
    const row = rows.get(s.id);
    check(
      row &&
        Number.isSafeInteger(s.id) &&
        s.id > 0 &&
        row.key.length === 3 &&
        row.key[0] === table[0].key[0] &&
        row.key[1] === 'categories' &&
        row.key[2] === s.id,
      'Clave distinta',
    );
    const normal = normalize(s.name);
    check(
      row.normal === normal &&
        row.hash === digest([row.key, normal, s]) &&
        Object.entries(s).every(([k, val]) => row[k] === val),
      'Diferencia de origen',
    );
    const link = { key: row.key, name: s.name, normalized: normal, hash: row.hash, id: null };
    const group =
      s.type !== 'asset' ? 2 : s.deleted ? 1 : !(s.models + s.active + s.archived) ? 0 : -1;
    check(
      Number(byId.has(s.id)) + Number(aliases.has(s.id)) + Number(excluded.has(s.id)) === 1,
      'Decisión no unívoca',
    );
    if (group >= 0) {
      check(excluded.has(s.id) && row.proposal === null, 'Exclusión alterada');
      groups[group]++;
      link.operation = 'retener';
    } else if (aliases.has(s.id)) {
      check(
        row.proposal?.idPropuesto === v.pc &&
          row.proposal?.nombre === pcName &&
          row.proposal?.conservar === true &&
          row.proposal?.requiereResponsiva === true,
        'Equivalencia distinta',
      );
      link.id = v.pc;
      link.operation = 'vincular';
    } else {
      const r = byId.get(s.id),
        data = fields(s.name, s.notes);
      check(
        r &&
          r.nombre === s.name &&
          r.notas === data.notas &&
          r.cantidadActivos === 0 &&
          r.activo === true &&
          digest(r) === digest({ idOrigen: s.id, ...row.proposal }),
        'Alta no aprobada',
      );
      check(!names.has(normal), 'Colisión de nombre normalizado');
      names.add(normal);
      // Decisión posterior de Sistemas. Las altas nuevas nunca generan obligaciones retroactivas.
      link.id = sha(JSON.stringify([v.proyecto, v.lote, row.key])).slice(0, 32);
      link.operation = 'crear';
      entries.push({ id: link.id, data, key: sha(normal), source: s.id });
    }
    links.push(link);
  }
  check(groups.join(',') === '4,20,21' && entries.length === 115, 'Exclusiones distintas');
  const body = {
    module: 'categorias',
    project,
    database: '(default)',
    batch: v.lote,
    original: pin,
    source: v.origen,
    revision: rev,
    until: v.vigencia,
    responsible: 'Coordinación de Sistemas',
    before,
    entries,
    links,
    hosting: v.hosting,
    service: v.servicio,
  };
  const plan = { body, fingerprint: digest(body) };
  validate(plan, plan.fingerprint, rev);
  return plan;
}

export function validate(plan, pin, rev) {
  const { body: b, fingerprint } = plan;
  check(
    fingerprint === pin && digest(b) === pin && digest(b.revision) === digest(rev),
    'Manifiesto o código alterado',
  );
  check(
    b.project === project &&
      b.database === '(default)' &&
      b.module === 'categorias' &&
      b.entries.length === 115 &&
      b.links.length === 165,
    'Alcance inválido',
  );
  protectedPair(b.before);
  const names = new Set(b.before.keys.map((k) => k.id)),
    ids = new Set(b.before.categories.map((c) => c.id));
  for (const e of b.entries) {
    const d = fields(e.data.nombre, e.data.notas);
    check(
      safeId(e.id) &&
        digest(d) === digest(e.data) &&
        e.key === sha(d.nombreNormalizado) &&
        !names.has(e.key) &&
        !ids.has(e.id),
      'Alta o reserva inconsistente',
    );
    check(
      b.links.some(
        (l) =>
          l.key[2] === e.source && l.id === e.id && l.name === d.nombre && l.operation === 'crear',
      ),
      'Vínculo inválido',
    );
    names.add(e.key);
    ids.add(e.id);
  }
  check(ids.size <= limit && ids.size === 117, 'Capacidad insuficiente');
}

export function classify(plan, snapshot) {
  const { before, entries } = plan.body;
  const { categories, keys } = snapshot;
  check(snapshot.protected === before.protected, 'Vínculo de Mantenimiento distinto');
  for (const [kind, docs] of Object.entries({ categories, keys })) {
    for (const old of before[kind]) {
      const now = docs.find((x) => x.id === old.id);
      check(
        now &&
          Object.entries(old).every(([k, v]) => now[k] === v) &&
          (kind !== 'categories' ||
            (now.requiereResponsiva ?? false) === (old.requiereResponsiva ?? false)),
        'Cambió un registro protegido',
      );
    }
  }
  const total = categories.length;
  const balance = { categories: total, keys: keys.length, snapshot: digest(snapshot) };
  if (total === 2 && keys.length === 2)
    return { ...balance, state: 'before', missing: entries.length };
  check(total === 2 + entries.length && total === keys.length, 'Saldo parcial o concurrente');
  const versions = new Set();
  for (const e of entries) {
    const doc = categories.find((c) => c.id === e.id),
      slot = keys.find((k) => k.id === e.key);
    check(doc && slot, 'ID o reserva divergente');
    const { id, modified, created, fechaCreacion, fechaActualizacion, ...data } = doc;
    check(digest(data) === digest(e.data), 'Contenido de alta alterado');
    check(modified && created === modified && slot.created === modified, 'Alta o reserva editada');
    check(
      Number.isFinite(Date.parse(fechaCreacion)) && fechaCreacion === fechaActualizacion,
      'Marcas de servidor inválidas',
    );
    check(
      digest(slot) ===
        digest({
          id: e.key,
          categoriaId: id,
          nombreNormalizado: e.data.nombreNormalizado,
          modified,
          created,
        }),
      'Reserva alterada',
    );
    versions.add(modified);
  }
  check(versions.size === 1, 'Versiones de incorporación incompatibles');
  return { ...balance, state: 'after', missing: 0, commit: [...versions][0] };
}

export function returnPlan(plan, snapshot, expected) {
  const state = classify(plan, snapshot);
  check(state.state === 'after' && state.snapshot === expected, 'Revisión posterior sin acreditar');
  return {
    fingerprint: plan.fingerprint,
    revision: state,
    mode: 'Propuesta sin ejecución. Requiere revisar dependencias y autorización independiente.',
    pairs: plan.body.entries.map((e) => ({ id: e.id, key: e.key, version: state.commit })),
  };
}

export function simulate(plan, snapshot = plan.body.before) {
  const first = classify(plan, snapshot),
    copy = structuredClone(snapshot);
  if (first.state === 'after') return { initial: first, proposed: 0, repeat: 0 };
  // La fecha ficticia solo existe en la copia en memoria.
  const stamp = '2000-01-01T00:00:00Z';
  for (const entry of plan.body.entries) {
    const times = { created: stamp, modified: stamp };
    copy.categories.push({
      id: entry.id,
      ...entry.data,
      ...times,
      fechaCreacion: stamp,
      fechaActualizacion: stamp,
    });
    copy.keys.push({
      id: entry.key,
      ...times,
      categoriaId: entry.id,
      nombreNormalizado: entry.data.nombreNormalizado,
    });
  }
  const second = classify(plan, copy);
  return {
    initial: first,
    proposed: first.missing,
    total: second.categories,
    reservations: second.keys,
    repeat: second.missing,
  };
}
