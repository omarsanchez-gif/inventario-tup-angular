import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
export const sha = (data) => createHash('sha256').update(data).digest('hex');
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, ordered(value[key])]),
    );
  return value;
}
export const digest = (data) => sha(JSON.stringify(ordered(data)));
export function check(ok, message) {
  if (!ok) throw new Error(message);
}
export function privatePath(p) {
  const full = realpathSync(p);
  const rel = relative(root, full);
  check(
    isAbsolute(rel) ||
      rel === '..' ||
      rel.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')),
    'Evidencia dentro del repositorio',
  );
  return full;
}
export const json = (p) => JSON.parse(readFileSync(privatePath(p), 'utf8').replace(/^\uFEFF/, ''));
export function record(dir, label, data) {
  const target = join(privatePath(dir), label + '.json');
  writeFileSync(target, JSON.stringify(data, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
    flush: true,
  });
  return target;
}
export function log(dir, phase, data) {
  record(dir, 'registro-' + Date.now() + '-' + randomUUID(), {
    at: new Date().toISOString(),
    phase,
    ...data,
  });
}
export function revision() {
  const files = [
    'scripts/migracion/core.mjs',
    'scripts/migracion/cli.mjs',
    'scripts/migracion/categorias.mjs',
    'scripts/migracion/firestore.mjs',
    'functions/lib/admin-categories.js',
    'functions/src/admin-categories.ts',
    'functions/src/firestore-categories.repository.ts',
    'package-lock.json',
  ];
  const hashes = Object.fromEntries(
    files.map((path) => [path, sha(readFileSync(join(root, path)))]),
  );
  return {
    base: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    mechanism: digest(hashes),
    validator: hashes['functions/src/admin-categories.ts'],
  };
}
export const controls = [
  'CA-12',
  'CA-19',
  'CA-18',
  'CA-23',
  'CA-24',
  'aislamiento',
  'retorno',
  'autorizacion',
];
export function validTime(a, until, now = Date.now()) {
  const start = Date.parse(a.from),
    end = Date.parse(a.until);
  check(start <= now && now < end && end <= Date.parse(until), 'Autorización fuera de vigencia');
}
export function authorize(plan, opts, identity, now = Date.now()) {
  check(
    opts.project === 'inventario-stg' &&
      opts.database === '(default)' &&
      ['categorias', 'fabricantes', 'areas'].includes(opts.module) &&
      opts.module === plan.body.module,
    'Destino, base o módulo no autorizado',
  );
  check(opts.confirm === plan.fingerprint, 'Confirmación de lote incorrecta');
  const source = privatePath(opts.approval);
  const approval = json(source);
  check(digest(approval) === opts.seal, 'Acta alterada');
  check(
    approval.project === opts.project &&
      approval.database === opts.database &&
      approval.module === opts.module &&
      approval.fingerprint === opts.confirm &&
      approval.responsible === plan.body.responsible &&
      approval.identity === identity,
    'Identidad o alcance distinto',
  );
  validTime(approval, plan.body.until, now);
  for (const control of controls) {
    const proof = approval.controls?.[control];
    check(
      proof?.accepted === true &&
        proof.file &&
        proof.file === basename(proof.file) &&
        proof.reference?.trim(),
      'Falta acreditar ' + control,
    );
    const path = privatePath(join(dirname(source), proof.file)),
      bytes = readFileSync(path);
    check(bytes.length > 0 && sha(bytes) === proof.sha256, 'Evidencia distinta para ' + control);
  }
  check(approval.recoveryPoint?.trim(), 'Sin punto recuperable');
  return approval;
}

// No hay reintentos ciegos. El resultado de una transacción incierta se determina
// mediante una nueva lectura del conjunto completo.
export async function execute({ store, plan, classify, guard, save, action }) {
  check(['apply', 'resume'].includes(action), 'Modo de escritura inválido');
  await guard();
  const initial = classify(plan, await store.read());
  if (initial.state === 'after') return { ...initial, written: 0 };
  check(initial.state === 'before', 'Saldo inesperado');
  await save('preparado', initial);
  let error;
  try {
    await store.create(plan, (snapshot) => {
      check(classify(plan, snapshot).state === 'before', 'Cambió el saldo en la transacción');
      return guard();
    });
  } catch (e) {
    error = e;
  }
  const actual = classify(plan, await store.read());
  await save('conciliado', { ...actual, uncertain: !!error });
  if (actual.state !== 'after') throw error ?? new Error('No se confirmó el lote');
  return { ...actual, written: error ? null : plan.body.entries.length, uncertain: !!error };
}
