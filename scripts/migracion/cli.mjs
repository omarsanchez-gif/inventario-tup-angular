import { parseArgs } from 'node:util';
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
} from './core.mjs';
import { classify, prepare, returnPlan, simulate, validate } from './categorias.mjs';

async function main() {
  const { values: opts, positionals } = parseArgs({
    allowPositionals: true,
    options: Object.fromEntries(
      [
        'matrix',
        'source',
        'original',
        'dir',
        'manifest',
        'fingerprint',
        'module',
        'database',
        'project',
        'approval',
        'seal',
        'confirm',
        'receipt',
      ].map((k) => [k, { type: 'string' }]),
    ),
  });
  check(positionals.length <= 1, 'Un modo por ejecución');
  const action = positionals[0] ?? 'simulate';
  const dir = privatePath(opts.dir);
  if (opts.module === 'areas') {
    const { run } = await import('./lote-areas.mjs');
    return run(action, opts, dir);
  }
  if (opts.module === 'fabricantes') {
    const { run } = await import('./lote-fabricantes.mjs');
    return run(action, opts, dir);
  }
  check(opts.module === 'categorias', 'Indique el módulo categorias');
  const rev = revision();
  if (action === 'prepare') {
    const plan = prepare(json(opts.matrix), json(opts.source), opts.original, rev);
    const file = record(dir, 'manifiesto-' + plan.fingerprint, plan);
    console.log(
      JSON.stringify({
        file,
        fingerprint: plan.fingerprint,
        revision: rev,
        entries: plan.body.entries.length,
      }),
    );
    return;
  }
  check(
    ['simulate', 'verify', 'apply', 'resume', 'return-plan'].includes(action) && opts.fingerprint,
    'Modo o huella no válidos',
  );
  const plan = json(opts.manifest);
  validate(plan, opts.fingerprint, rev);
  const key = {
    module: plan.body.module,
    fingerprint: plan.fingerprint,
    revision: rev,
    batch: plan.body.batch,
    responsible: plan.body.responsible,
  };
  const save = (phase, result) => log(dir, phase, { ...key, result });
  if (action === 'simulate') {
    const initial = simulate(plan);
    save('simulación local', initial);
    console.log(initial);
    return;
  }
  opts.action = action;
  const write = ['apply', 'resume'].includes(action);
  if (write)
    check(
      opts.approval && opts.seal && opts.confirm === plan.fingerprint,
      'Acta y confirmación específica requeridas',
    );
  const { staging } = await import('./firestore.mjs');
  const { store, identity } = await staging(opts, plan);
  if (write) {
    const guard = () => {
      validate(plan, opts.fingerprint, revision());
      const evidence = authorize(plan, opts, identity);
      check(digest(json(opts.manifest)) === digest(plan), 'Manifiesto alterado tras abrir');
      return evidence;
    };
    const proof = guard();
    save('control previo', {
      identity,
      recoveryPoint: proof.recoveryPoint,
      approval: opts.seal,
      expires: proof.until,
    });
    const result = await execute({ store, plan, classify, guard, save, action });
    console.log(result);
  } else {
    const snapshot = await store.read();
    record(dir, 'lectura-' + Date.now(), {
      ...key,
      snapshot,
      identity,
      at: new Date().toISOString(),
    });
    const current = classify(plan, snapshot);
    if (action === 'return-plan') {
      const confirmation = json(opts.receipt);
      check(
        confirmation.fingerprint === plan.fingerprint && confirmation.result?.state === 'after',
        'Falta comprobación posterior',
      );
      save('propuesta de retorno', returnPlan(plan, snapshot, confirmation.result.snapshot));
    } else {
      save('verificación', current);
      save('simulación tras lectura', simulate(plan, snapshot));
    }
    console.log(current);
  }
}
main().catch((e) => {
  console.error('Proceso detenido.', e.message);
  process.exitCode = 1;
});
