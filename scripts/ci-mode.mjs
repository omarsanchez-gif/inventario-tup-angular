import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const documentation = [
  /^README\.md$/u,
  /^specs\/(?:arquitectura|estado-actual|integraciones|matriz-trazabilidad|modelo-datos|plan-siguientes-modulos|reglas-negocio)\.md$/u,
  /^specs\/(?:auditorias|registros)\/[a-z0-9][a-z0-9-]*\.md$/u,
  /^specs\/decisiones\/ADR-\d{3}-[a-z0-9-]+\.md$/u,
  /^specs\/migracion\/(?:contrato-migracion|criterios-aceptacion|decisiones-pendientes|limites-catalogos|matriz-equivalencias)\.md$/u,
  /^specs\/(?:calidad|design-system|modulo-(?:activos|areas|campus|categorias|dashboard|fabricantes|layout|mantenimiento|modelos-activos|responsivas))\/(?:spec|tareas|pruebas)\.md$/u,
];
const sensitive =
  /(?:^|[-/])(?:auth|autorizacion|credenciales|firebase|iam|permisos|secretos|seguridad)(?:[-.]|$)/iu;

function git(cwd, ...args) {
  const bytes = execFileSync('git', ['--no-replace-objects', ...args], {
    cwd,
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// Sin detección de renombres, Git entrega tanto la baja como el alta. Los
// registros raw y numstat deben coincidir incluso para rutas con tabuladores.
export function parseChanges(raw) {
  if (!raw) return [];
  const fields = raw.split('\0');
  if (fields.pop() !== '' || fields.length % 3 !== 0) throw new Error('Diff incompleto');
  const count = fields.length / 3;
  const files = [];
  for (let i = 0; i < count; i++) {
    const header = /^:(\d{6}) (\d{6}) [a-f0-9]{40} [a-f0-9]{40} ([A-Z])$/u.exec(fields[2 * i]);
    const path = fields[2 * i + 1];
    const stats = /^(\d+|-)\t(\d+|-)\t(.*)$/su.exec(fields[2 * count + i]);
    if (!header || !path || stats?.[3] !== path) throw new Error('Ruta sin verificar');
    const [, before, after, status] = header;
    const regular = { A: '000000 100644', M: '100644 100644', D: '100644 000000' };
    const allowed =
      regular[status] === before + ' ' + after &&
      stats[1] !== '-' &&
      stats[2] !== '-' &&
      !sensitive.test(path) &&
      documentation.some((rule) => rule.test(path));
    files.push({ status, path, allowed });
  }
  return files;
}

function changes(cwd, from, to) {
  return parseChanges(
    git(
      cwd,
      'diff',
      '--raw',
      '--numstat',
      '--no-abbrev',
      '-z',
      '--no-renames',
      '--no-ext-diff',
      '--no-textconv',
      '--ignore-submodules=none',
      from,
      to,
      '--',
    ),
  );
}

const commit = (sha) =>
  typeof sha === 'string' && /^[a-f0-9]{40}$/u.test(sha) && !/^0+$/u.test(sha);

export async function baseApproved(branch, sha, env = process.env, request = fetch) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPOSITORY) return false;
  const query = new URLSearchParams({ event: 'push', branch, head_sha: sha, per_page: '1' });
  const response = await request(
    'https://api.github.com/repos/' +
      env.GITHUB_REPOSITORY +
      '/actions/workflows/ci.yml/runs?' +
      query,
    {
      headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN },
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) return false;
  // Consultar el último resultado, sin filtrar previamente por éxito.
  const run = (await response.json()).workflow_runs?.[0];
  return (
    run?.path === '.github/workflows/ci.yml' &&
    run.event === 'push' &&
    run.head_branch === branch &&
    run.head_sha === sha &&
    run.status === 'completed' &&
    run.conclusion === 'success'
  );
}

export async function classify({ event, ref, sha, payload }, cwd, approved = baseApproved) {
  let files = [];
  const integral = (reason) => ({ mode: 'integral', reason, files });
  try {
    if (
      !commit(sha) ||
      git(cwd, 'rev-parse', 'HEAD').trim() !== sha ||
      git(cwd, 'rev-parse', '--is-shallow-repository').trim() !== 'false'
    ) {
      return integral('Checkout incompleto o distinto del evento');
    }
    let branch, base;
    if (event === 'push') {
      branch = ref === 'refs/heads/desarrollo' ? 'desarrollo' : 'main';
      base = payload.before;
      if (payload.ref !== ref || payload.after !== sha || !commit(base)) {
        return integral('Referencias de push incompletas');
      }
      files = changes(cwd, base, sha);
      if (ref !== 'refs/heads/desarrollo') return integral('Push a main u otra referencia');
      if (
        payload.forced !== false ||
        payload.deleted !== false ||
        payload.created !== false ||
        git(cwd, 'merge-base', base, sha).trim() !== base
      ) {
        return integral('Push sin continuidad verificable');
      }
    } else if (event === 'pull_request') {
      const pr = payload.pull_request;
      branch = pr.base.ref;
      base = pr.base.sha;
      const head = pr.head.sha;
      if (
        !['desarrollo', 'main'].includes(branch) ||
        !commit(base) ||
        !commit(head) ||
        !Number.isInteger(payload.number) ||
        ref !== 'refs/pull/' + payload.number + '/merge' ||
        git(cwd, 'rev-list', '--parents', '-1', sha).trim() !== [sha, base, head].join(' ')
      ) {
        return integral('Base, punta o combinación del PR sin verificar');
      }
      const ancestor = git(cwd, 'merge-base', '--all', base, head).trim();
      if (!commit(ancestor)) return integral('Ancestro común ambiguo');
      const proposed = changes(cwd, ancestor, head);
      const merged = changes(cwd, base, sha);
      files = [
        ...new Map([...proposed, ...merged].map((file) => [JSON.stringify(file), file])).values(),
      ];
      if (!proposed.length || !merged.length) return integral('Comparación de PR vacía');
    } else {
      return integral('Evento fuera de la lista permitida');
    }
    if (!files.length || files.some((file) => !file.allowed)) {
      return integral('Sin cambios verificables o con archivos fuera de la lista documental');
    }
    if (!(await approved(branch, base)))
      return integral('Sin CI de push aprobada para la base exacta');
    return {
      mode: 'documental',
      reason: 'Solo Markdown permitido sobre base validada ' + base,
      files,
    };
  } catch {
    return integral('No se pudo comprobar todo el historial, el diff o la validación de la base');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env;
  let payload;
  try {
    payload = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
  } catch {
    console.log('Evento ilegible. Se exige la validación integral.');
  }
  const { mode, reason, files } = await classify(
    {
      event: env.GITHUB_EVENT_NAME,
      ref: env.GITHUB_REF,
      sha: env.GITHUB_SHA,
      payload,
    },
    process.cwd(),
  );
  console.log(mode, reason);
  for (const file of files)
    console.log(
      'Git',
      file.status,
      JSON.stringify(file.path).replaceAll('#', '%23'),
      file.allowed ? 'permitido' : 'integral',
    );
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, 'mode=' + mode + '\n');
  if (env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      env.GITHUB_STEP_SUMMARY,
      '## Validación ' +
        mode +
        '\n\n' +
        reason +
        '. Archivos evaluados en el registro de clasificación (' +
        files.length +
        ').\n\n',
    );
}
