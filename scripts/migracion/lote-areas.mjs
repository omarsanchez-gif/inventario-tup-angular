import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { check, digest, execute, authorize, revision, root, sha, json, log } from './core.mjs';
import { areaKey, validateState, limit, simulate as projectAreas } from './areas.mjs';
import { normalizeAreaName, hasVisibleAreaName } from '../../functions/lib/admin-areas.js';

const moduleName = 'areas',
  project = 'inventario-stg',
  database = '(default)';
const hex = (x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const same = (a, b) => digest(a) === digest(b);
const order = (rows) => rows.sort((a, b) => a.id.localeCompare(b.id));
export function code() {
  const shared = revision();
  const files = [
    'scripts/migracion/areas.mjs',
    'scripts/migracion/lote-areas.mjs',
    'functions/lib/admin-areas.js',
    'functions/lib/admin-campuses.js',
    'functions/src/admin-areas.ts',
    'functions/src/admin-campuses.ts',
    'functions/src/firestore-areas.repository.ts',
    'functions/src/firestore-campuses.repository.ts',
  ];
  const hashes = Object.fromEntries(files.map((f) => [f, sha(readFileSync(join(root, f)))]));
  return { base: shared.base, mechanism: digest([shared, hashes]), validator: hashes[files[2]] };
}

export async function prepare(before, proposals, scope, rev = code()) {
  const result = await projectAreas(before, proposals);
  const entries = [],
    links = [];
  for (const r of result.rows) {
    const data = {
      campusId: r.campusId,
      nombre: r.name,
      nombreNormalizado: r.normal,
      notas: null,
      activo: true,
    };
    if (r.action === 'coincidencia') links.push({ sources: r.ids, id: r.id, key: r.key });
    else {
      check(r.action === 'alta propuesta', 'Equivalencia no autorizada');
      entries.push({
        id: sha(JSON.stringify([scope.batch, r.key])).slice(0, 32),
        key: r.key,
        data,
        sources: r.ids,
      });
    }
  }
  const counters = before.campus.map((c) => ({
    id: c.id,
    from: c.cantidadAreas,
    to: result.after.campus.find((x) => x.id === c.id).cantidadAreas,
  }));
  const body = {
    ...scope,
    revision: rev,
    module: moduleName,
    project,
    database,
    before,
    entries,
    links,
    counters,
    total: result.after.areas.length,
  };
  const plan = { body, fingerprint: digest(body) };
  validate(plan, plan.fingerprint, rev);
  return plan;
}

export function validate(plan, pin, rev) {
  const b = plan.body;
  check(
    hex(pin) && pin === plan.fingerprint && pin === digest(b) && same(rev, b.revision),
    'Huella o revisión distinta',
  );
  check(
    b.module === moduleName &&
      b.project === project &&
      b.database === database &&
      b.batch &&
      b.responsible === 'Coordinación de Sistemas' &&
      hex(b.identity) &&
      b.service &&
      b.hosting &&
      hex(b.original) &&
      hex(b.source) &&
      hex(b.mandate) &&
      hex(b.recovery) &&
      b.cost > 0 &&
      b.cost <= 0.01 &&
      Date.parse(b.from) < Date.parse(b.until),
    'Destino, revisión o presupuesto inválido',
  );
  const { keys, campuses, areas } = validateState(b.before);
  check(
    campuses.size === 2 &&
      areas.size === 2 &&
      b.entries.length === 27 &&
      b.links.length === 2 &&
      b.total === 29 &&
      b.total <= limit &&
      b.counters.length === 2,
    'Saldo territorial distinto',
  );
  check(
    Object.values(b.before).every((rows) => rows.every((r) => r.modified && r.created)),
    'Faltan versiones',
  );
  const ids = new Set(areas.keys()),
    reservations = new Set(keys.keys());
  check(
    new Set(b.links.map((l) => l.id)).size === 2 &&
      b.links.every((l) => areas.get(l.id)?.activo && keys.get(l.key)?.areaId === l.id),
    'Vínculo previo incorrecto',
  );
  const refs = [...b.links, ...b.entries].flatMap((e) => {
    check(e.sources.length > 0, 'Sin origen');
    return e.sources;
  });
  check(
    refs.length === 31 &&
      refs.every((x) => Number.isSafeInteger(x) && x > 0) &&
      new Set(refs).size === 31,
    'Origen incompleto o repetido',
  );
  for (const e of b.entries) {
    const d = e.data,
      n = normalizeAreaName(d.nombre);
    check(
      campuses.has(d.campusId) &&
        hasVisibleAreaName(d.nombre) &&
        d.nombre === d.nombre.trim().replace(/\s+/gu, ' ') &&
        [...d.nombre].length <= 120 &&
        same(d, {
          campusId: d.campusId,
          nombre: d.nombre,
          nombreNormalizado: n,
          notas: null,
          activo: true,
        }),
      'Datos de área inválidos',
    );
    check(
      e.key === areaKey(d.campusId, n) &&
        !reservations.has(e.key) &&
        !ids.has(e.id) &&
        e.id === sha(JSON.stringify([b.batch, e.key])).slice(0, 32),
      'Reserva o ID distintos',
    );
    ids.add(e.id);
    reservations.add(e.key);
  }
  for (const c of campuses.values()) {
    const n = b.entries.filter((e) => e.data.campusId === c.id).length;
    check(
      c.activo &&
        ((c.cantidadAreas === 2 && n === 15) || (c.cantidadAreas === 0 && n === 12)) &&
        b.counters.some((x) =>
          same(x, { id: c.id, from: c.cantidadAreas, to: c.cantidadAreas + n }),
        ),
      'Contador o sede distintos',
    );
  }
}

// Se compara el conjunto completo, incluidos cambios de versión y reservas, sin fiarse solo del saldo.
function projected(plan, version, date) {
  const b = plan.body,
    s = structuredClone(b.before);
  for (const c of s.campus) {
    c.cantidadAreas = b.counters.find((x) => x.id === c.id).to;
    c.fechaActualizacion = date;
    c.modified = version;
  }
  for (const e of b.entries) {
    const pair = { created: version, modified: version };
    s.areas.push({ id: e.id, ...e.data, ...pair, fechaCreacion: date, fechaActualizacion: date });
    s.areas_claves.push({
      id: e.key,
      ...pair,
      areaId: e.id,
      campusId: e.data.campusId,
      nombreNormalizado: e.data.nombreNormalizado,
    });
  }
  order(s.areas);
  order(s.areas_claves);
  return s;
}
export function classify(plan, s) {
  const b = plan.body;
  validateState(s);
  const prior = same(s, b.before);
  if (!prior) {
    const item = s.areas.find((a) => a.id === b.entries[0].id);
    check(
      item?.modified &&
        item.fechaCreacion &&
        same(s, projected(plan, item.modified, item.fechaCreacion)),
      'Saldo parcial o revisión ajena al lote',
    );
  }
  return {
    state: prior ? 'before' : 'after',
    snapshot: digest(s),
    count: s.areas.length,
    keys: s.areas_claves.length,
    counters: s.campus.map((c) => c.cantidadAreas),
  };
}
export function simulate(plan, initial = plan.body.before) {
  const state = classify(plan, initial);
  if (state.state === 'after') return { ...state, proposed: 0, counterChanges: 0 };
  const next = projected(plan, 'simulada', 'simulada'),
    repeat = simulate(plan, next);
  return {
    ...classify(plan, next),
    proposed: plan.body.entries.length,
    counterChanges: 2,
    repeat: repeat.proposed,
    repeatCounters: repeat.counterChanges,
  };
}
export function returnPlan(plan, s, receipt) {
  const state = classify(plan, s);
  check(state.state === 'after' && state.snapshot === receipt, 'Retorno sin comprobación');
  return {
    executed: false,
    pairs: plan.body.entries.map((e) => ({
      id: e.id,
      key: e.key,
      version: s.areas.find((a) => a.id === e.id).modified,
    })),
    counters: plan.body.before.campus.map((c) => ({
      id: c.id,
      value: c.cantidadAreas,
      date: c.fechaActualizacion,
      version: s.campus.find((x) => x.id === c.id).modified,
    })),
  };
}
export function guard(plan, opts, identity) {
  validate(plan, opts.confirm, code());
  const b = plan.body;
  check(
    identity === b.identity && same(json(opts.manifest), plan),
    'Operador o expediente distinto',
  );
  const evidence = authorize(plan, opts, identity);
  const dir = dirname(opts.approval);
  check(
    evidence.batch === b.batch &&
      evidence.from === b.from &&
      evidence.until === b.until &&
      evidence.mechanism === b.revision.mechanism &&
      evidence.recoveryPoint === b.point,
    'Ventana o recuperación distinta',
  );
  check(!existsSync(join(dir, 'cierre-ventana.json')), 'Autorización agotada');
  return evidence;
}
export async function run(action, opts, dir) {
  check(['simulate', 'apply', 'resume', 'verify', 'return-plan'].includes(action), 'Modo inválido');
  const plan = json(opts.manifest);
  validate(plan, opts.fingerprint, code());
  const save = (phase, result) =>
    log(dir, phase, { module: moduleName, fingerprint: plan.fingerprint, result });
  if (action === 'simulate') {
    const result = simulate(plan);
    save('simulación', result);
    console.log(result);
    return;
  }
  const writing = ['apply', 'resume'].includes(action);
  if (writing) guard(plan, opts, plan.body.identity);
  const { staging } = await import('./firestore.mjs');
  const { store, identity } = await staging({ ...opts, action }, plan);
  if (writing) {
    const verify = () => guard(plan, opts, identity);
    const proof = verify();
    save('autorización', { identity, batch: proof.batch, until: proof.until });
    const result = await execute({ store, plan, guard: verify, save, action, classify });
    save('resultado', result);
    console.log(result);
    return;
  }
  const snapshot = await store.read(),
    current = classify(plan, snapshot);
  if (action === 'return-plan') {
    const r = json(opts.receipt);
    check(
      r.fingerprint === plan.fingerprint &&
        r.phase === 'verificación' &&
        r.result?.state === 'after',
      'Recibo incorrecto',
    );
    save('propuesta de retorno', returnPlan(plan, snapshot, r.result.snapshot));
    return;
  }
  save('verificación', current);
  const run = simulate(plan, snapshot);
  save('repetición', run);
  console.log(run);
}
