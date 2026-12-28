import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  authorize,
  check,
  digest,
  execute,
  json,
  log,
  privatePath,
  record,
  revision,
  root,
  sha,
} from './core.mjs';
import { draft } from './fabricantes.mjs';
import {
  normalizeManufacturerName as normalize,
  MAX_SUPPORTED_MANUFACTURERS as limit,
} from '../../functions/lib/admin-manufacturers.js';

const moduleName = 'fabricantes',
  project = 'inventario-stg',
  database = '(default)';
const hex = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
export function code() {
  const files = [
    'scripts/migracion/fabricantes.mjs',
    'scripts/migracion/lote-fabricantes.mjs',
    'functions/lib/admin-manufacturers.js',
    'functions/src/admin-manufacturers.ts',
    'functions/src/firestore-manufacturers.repository.ts',
  ];
  const shared = revision(),
    hashes = Object.fromEntries(files.map((p) => [p, sha(readFileSync(join(root, p)))]));
  return { base: shared.base, mechanism: digest([shared, hashes]), validator: hashes[files[2]] };
}
function index(s) {
  check(s.items.length === s.keys.length && s.items.length <= limit, 'Capacidad o reserva ausente');
  const ids = new Map(s.items.map((i) => [i.id, i])),
    keys = new Map(s.keys.map((k) => [k.id, k]));
  check(ids.size === s.items.length && keys.size === s.keys.length, 'ID repetido');
  for (const i of s.items) {
    const n = normalize(i.nombre),
      k = keys.get(sha(n));
    check(
      /^[a-zA-Z0-9_-]{1,128}$/.test(i.id) &&
        n &&
        i.nombreNormalizado === n &&
        typeof i.activo === 'boolean' &&
        k?.fabricanteId === i.id &&
        k.nombreNormalizado === n,
      'Reserva inválida',
    );
  }
  return { ids, keys };
}
const stable = (batch, k) => sha(JSON.stringify([project, batch, k])).slice(0, 32);
export async function prepare(matrix, source, pin, rev) {
  const { version: v, rows, prior } = matrix;
  check(
    hex(pin) &&
      pin === digest({ version: v, rows }) &&
      v.initial === source.sha256 &&
      source.sha256 === digest(source.manifest),
    'Corte de decisión alterado',
  );
  check(
    v.source === source.manifest.source &&
      v.base === rev.base &&
      v.before === digest(prior) &&
      v.project === project &&
      v.database === database,
    'Destino o base distinto',
  );
  check(
    rows.length === 145 &&
      new Set(rows.map((r) => r.id)).size === 145 &&
      rows.every(
        (r) =>
          Number.isSafeInteger(r.id) &&
          r.id > 0 &&
          hex(r.hash) &&
          r.reason &&
          (r.status === 'vigente' || (r.status === 'baja' && !r.dest)),
      ) &&
      rows.filter((r) => r.status === 'baja').length === 1,
    'Conciliación incompleta',
  );
  const added = new Set(v.additional.map((a) => a.name));
  check(
    added.size === v.additional.length &&
      v.additional.every((a) => a.evidence?.length && a.refs?.length),
    'Falta evidencia de ampliación',
  );
  const entries = [];
  for (const r of v.proposals) {
    const data = await draft(r.nombre, null),
      key = sha(data.nombreNormalizado);
    const ids = rows.filter((x) => x.dest === r.nombre).map((x) => x.id);
    check(
      data.nombre === r.nombre &&
        digest(ids) === digest(r.sources) &&
        ids.length > 0 !== added.has(r.nombre),
      'Vínculo inválido',
    );
    const original = source.manifest.entries.find((e) => e.reservation === key);
    if (original) check(digest(original.data) === digest(data), 'Cambio en alta previa');
    entries.push({ id: original?.proposedId ?? stable(v.batch, key), key, data, sources: ids });
  }
  check(
    source.manifest.entries.length === 112 &&
      source.manifest.entries.every((e) =>
        entries.some((x) => x.id === e.proposedId && x.key === e.reservation),
      ),
    'Falta propuesta previa',
  );
  check(
    rows.every((r) => !r.dest || entries.some((e) => e.data.nombre === r.dest)) &&
      [...added].every((n) => entries.some((e) => e.data.nombre === n)),
    'Falta destino',
  );
  const excluded = rows.find((r) => r.status === 'baja').id;
  const body = {
    ...v,
    module: moduleName,
    revision: rev,
    original: pin,
    before: prior,
    excluded,
    entries,
  };
  delete body.proposals;
  const plan = { body, fingerprint: digest(body) };
  validate(plan, plan.fingerprint, rev);
  return plan;
}
export function validate(plan, pin, rev) {
  const b = plan.body;
  check(
    hex(pin) && pin === plan.fingerprint && pin === digest(b) && digest(rev) === digest(b.revision),
    'Manifiesto o revisión distintos',
  );
  check(
    b.module === moduleName &&
      Number.isSafeInteger(b.excluded) &&
      b.excluded > 0 &&
      b.project === project &&
      b.database === database &&
      hex(b.identity) &&
      b.service &&
      b.hosting &&
      b.batch &&
      b.responsible === 'Coordinación de Sistemas',
    'Destino no autorizado',
  );
  const { ids, keys } = index(b.before);
  check(
    b.before.items.length === 2 &&
      b.before.items.every((i) => i.activo && i.modified) &&
      b.before.keys.every((i) => i.modified),
    'Protecciones no acreditadas',
  );
  const n = b.entries.length;
  check(
    n >= 112 &&
      n <= 129 &&
      b.before.items.length + n <= limit &&
      n + b.before.items.length === b.total &&
      b.cost <= 0.01 &&
      b.cost > 0 &&
      Date.parse(b.until) > Date.parse(b.from),
    'Capacidad, vigencia o presupuesto inválido',
  );
  const used = new Set();
  for (const e of b.entries) {
    const d = e.data,
      normal = normalize(d.nombre);
    check(
      /^[a-f0-9]{32}$/.test(e.id) && !ids.has(e.id) && !keys.has(e.key) && sha(normal) === e.key,
      'Colisión o reserva incorrecta',
    );
    check(
      normal === d.nombreNormalizado &&
        d.nombre === d.nombre.trim().replace(/\s+/gu, ' ') &&
        [...d.nombre].length <= 120 &&
        /[^\p{C}\p{Z}\p{M}]/u.test(normal) &&
        digest(d) ===
          digest({ nombre: d.nombre, nombreNormalizado: normal, activo: true, notas: null }),
      'Esquema inválido',
    );
    for (const id of e.sources) {
      check(
        Number.isSafeInteger(id) && id > 0 && id !== b.excluded && !used.has(id),
        'Referencia duplicada o eliminada',
      );
      used.add(id);
    }
    ids.set(e.id, e);
    keys.set(e.key, e);
  }
}
export function classify(plan, s) {
  const b = plan.body,
    { ids, keys } = index(s);
  for (const i of b.before.items)
    check(ids.has(i.id) && digest(ids.get(i.id)) === digest(i), 'Fabricante protegido distinto');
  for (const k of b.before.keys)
    check(keys.has(k.id) && digest(keys.get(k.id)) === digest(k), 'Reserva previa distinta');
  const baseline = s.items.length === b.before.items.length;
  if (!baseline) {
    check(s.items.length === b.total, 'Saldo parcial o ajeno al lote');
    const times = new Set();
    for (const e of b.entries) {
      const i = ids.get(e.id),
        k = keys.get(e.key);
      check(
        i &&
          k &&
          i.modified &&
          i.modified === i.created &&
          i.modified === k.modified &&
          k.created === k.modified &&
          i.fechaCreacion &&
          i.fechaCreacion === i.fechaActualizacion,
        'Par incompleto o editado',
      );
      const { modified, created, fechaCreacion, fechaActualizacion, ...row } = i;
      check(
        digest(row) === digest({ id: e.id, ...e.data }) &&
          digest(k) ===
            digest({
              id: e.key,
              modified,
              created,
              fabricanteId: e.id,
              nombreNormalizado: e.data.nombreNormalizado,
            }),
        'Datos de lote distintos',
      );
      times.add(modified);
    }
    check(times.size === 1, 'Revisiones ajenas a la transacción');
  }
  return {
    state: baseline ? 'before' : 'after',
    count: ids.size,
    keys: keys.size,
    snapshot: digest(s),
  };
}
export function simulate(plan, initial = plan.body.before) {
  const state = classify(plan, initial);
  if (state.state === 'after') return { ...state, proposed: 0 };
  const s = structuredClone(initial);
  for (const e of plan.body.entries) {
    const t = { created: 'local', modified: 'local' };
    s.items.push({
      ...t,
      id: e.id,
      ...e.data,
      fechaCreacion: 'local',
      fechaActualizacion: 'local',
    });
    s.keys.push({
      ...t,
      id: e.key,
      fabricanteId: e.id,
      nombreNormalizado: e.data.nombreNormalizado,
    });
  }
  return {
    ...classify(plan, s),
    proposed: plan.body.entries.length,
    repeat: simulate(plan, s).proposed,
  };
}
export function returnPlan(plan, s, pin) {
  const state = classify(plan, s);
  check(state.state === 'after' && state.snapshot === pin, 'Falta revisión de retorno');
  const { ids } = index(s);
  return {
    executed: false,
    pairs: plan.body.entries.map((e) => ({
      id: e.id,
      key: e.key,
      version: ids.get(e.id).modified,
    })),
  };
}
export function guard(plan, opts, identity) {
  validate(plan, opts.confirm, code());
  check(
    plan.body.identity === identity && digest(json(opts.manifest)) === digest(plan),
    'Manifiesto u operador alterado',
  );
  const proof = authorize(plan, opts, identity);
  check(
    proof.from === plan.body.from &&
      proof.until === plan.body.until &&
      proof.batch === plan.body.batch &&
      proof.mechanism === plan.body.revision.mechanism,
    'Ventana o revisión distinta',
  );
  check(
    !existsSync(join(dirname(privatePath(opts.approval)), 'cierre-ventana.json')),
    'Ventana terminada',
  );
  return proof;
}
export async function run(action, opts, dir) {
  const rev = code();
  if (action === 'prepare') {
    const plan = await prepare(json(opts.matrix), json(opts.source), opts.original, rev);
    record(dir, 'manifiesto-' + plan.fingerprint, plan);
    console.log(
      JSON.stringify({
        fingerprint: plan.fingerprint,
        revision: rev,
        count: plan.body.entries.length,
        total: plan.body.total,
      }),
    );
    return;
  }
  check(['simulate', 'verify', 'return-plan', 'apply', 'resume'].includes(action), 'Modo inválido');
  const plan = json(opts.manifest);
  validate(plan, opts.fingerprint, rev);
  const save = (phase, result) =>
    log(dir, phase, { module: moduleName, fingerprint: plan.fingerprint, revision: rev, result });
  if (action === 'simulate') {
    const result = simulate(plan);
    save('simulación', result);
    console.log(result);
    return;
  }
  const write = ['apply', 'resume'].includes(action);
  if (write) {
    check(
      opts.approval && opts.seal && opts.confirm === plan.fingerprint,
      'Se requiere acta, sello y confirmación',
    );
    guard(plan, opts, plan.body.identity);
  }
  const { staging } = await import('./firestore.mjs');
  const { store, identity } = await staging({ ...opts, action }, plan);
  if (write) {
    const verify = () => guard(plan, opts, identity);
    const evidence = verify();
    save('autorización', { identity, seal: opts.seal, until: evidence.until });
    const result = await execute({ store, plan, guard: verify, save, action, classify });
    save('resultado', result);
    console.log(result);
    return;
  }
  const snapshot = await store.read(),
    current = classify(plan, snapshot);
  if (action === 'return-plan') {
    const receipt = json(opts.receipt);
    check(
      receipt.fingerprint === plan.fingerprint &&
        receipt.result?.state === 'after' &&
        receipt.phase === 'verificación',
      'Falta comprobación independiente',
    );
    save('propuesta de retorno', returnPlan(plan, snapshot, receipt.result.snapshot));
  } else {
    save('verificación', current);
    const sim = simulate(plan, snapshot);
    save('repetición', sim);
    console.log({ ...current, proposed: sim.proposed });
  }
}
