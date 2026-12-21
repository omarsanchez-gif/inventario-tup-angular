import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { baseApproved, classify, parseChanges } from './ci-mode.mjs';
import { affectedPaths, blocks, checkLinks } from './check-doc-links.mjs';

// Historial local sin remoto. commit-tree permite simular los dos padres del PR.
const root = mkdtempSync(join(tmpdir(), 'tup-ci-'));
after(() => rmSync(root, { recursive: true, force: true }));
const git = (...args) =>
  execFileSync('git', ['-c', 'user.name=CI', '-c', 'user.email=ci@example.invalid', ...args], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
git('init', '-q');
const write = (name, content) => writeFileSync(join(root, name), content);
const save = (...parents) => {
  git('add', '-A');
  const sha = git(
    'commit-tree',
    git('write-tree'),
    ...parents.flatMap((p) => ['-p', p]),
    '-m',
    'fixture',
  );
  git('update-ref', 'HEAD', sha);
  return sha;
};
write('README.md', 'A');
write('app.ts', 'a');
const base = save();
write('README.md', 'B');
const docs = save(base);
const merged = save(base, docs);
const approved = async () => true;
const push = (before, after, branch = 'desarrollo') => {
  const ref = 'refs/heads/' + branch;
  return {
    event: 'push',
    ref,
    sha: after,
    payload: { ref, before, after, forced: false, deleted: false, created: false },
  };
};
const pr = (branch) => ({
  event: 'pull_request',
  ref: 'refs/pull/12/merge',
  sha: merged,
  payload: { number: 12, pull_request: { base: { ref: branch, sha: base }, head: { sha: docs } } },
});
const result = (input, check = approved) => classify(input, root, check);

test('CAL-010 PR a desarrollo y main y push documental en desarrollo verifican la base exacta', async () => {
  for (const branch of ['desarrollo', 'main']) {
    const decision = await result(pr(branch), async (name, sha) => name === branch && sha === base);
    assert.equal(decision.mode, 'documental');
    assert.deepEqual(
      decision.files.map((f) => f.path),
      ['README.md'],
    );
  }
  assert.equal((await result(push(base, merged))).mode, 'documental');
  assert.equal((await result(push(base, merged, 'main'))).mode, 'integral');
  assert.equal((await result(push(base, merged, 'otra'))).mode, 'integral');
});

test('CAL-010 ausencia de base aprobada, checkout incompleto o PR incoherente exigen integral', async () => {
  const broken = pr('main');
  broken.payload.pull_request.head.sha = base;
  for (const event of [
    broken,
    pr('otra'),
    push(base, docs),
    push(merged, merged),
    push('0'.repeat(40), merged),
    push('f'.repeat(40), merged),
    { ...pr('main'), payload: {} },
    { ...pr('main'), event: 'workflow_dispatch' },
  ]) {
    assert.equal((await result(event)).mode, 'integral');
  }
  const forced = push(base, merged);
  forced.payload.forced = true;
  assert.equal((await result(forced)).mode, 'integral');
  assert.equal((await result(pr('main'), async () => false)).mode, 'integral');
  assert.equal(
    (
      await result(pr('main'), async () => {
        throw new Error('API');
      })
    ).mode,
    'integral',
  );
});

test('CAL-010 el estado de otro SHA, rama, evento o workflow no valida la base', async () => {
  const env = { GITHUB_TOKEN: 'synthetic', GITHUB_REPOSITORY: 'org/test' };
  const run = {
    head_branch: 'main',
    head_sha: base,
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    path: '.github/workflows/ci.yml',
  };
  const verify = (overrides) =>
    baseApproved('main', base, env, async () => ({
      ok: true,
      json: async () => ({ workflow_runs: [{ ...run, ...overrides }] }),
    }));
  assert.equal(await verify({}), true);
  for (const bad of [
    { head_branch: 'desarrollo' },
    { head_sha: docs },
    { event: 'pull_request' },
    { path: 'other.yml' },
    { status: 'queued' },
    { conclusion: 'failure' },
  ]) {
    assert.equal(await verify(bad), false);
  }
  assert.equal(await baseApproved('main', base, {}), false);
  assert.equal(await baseApproved('main', base, env, async () => ({ ok: false })), false);
});

function record(path, status = 'M', modes = '100644 100644', stats = '1\t1') {
  return (
    ':' +
    modes +
    ' ' +
    base +
    ' ' +
    docs +
    ' ' +
    status +
    '\0' +
    path +
    '\0' +
    stats +
    '\t' +
    path +
    '\0'
  );
}

test('CAL-010 solo Markdown regular de rutas permitidas, sin binarios, enlaces simbólicos ni ejecutables', () => {
  for (const path of [
    'README.md',
    'specs/auditorias/cierre-fase-2.md',
    'specs/decisiones/ADR-005-imagenes.md',
    'specs/estado-actual.md',
    'specs/registros/2026-12.md',
    'specs/modulo-activos/spec.md',
    'specs/matriz-trazabilidad.md',
  ]) {
    assert.equal(parseChanges(record(path))[0].allowed, true, path);
  }
  for (const path of [
    'app.ts',
    'app.scss',
    'a.spec.ts',
    '.github/workflows/ci.yml',
    'scripts/ci-mode.mjs',
    'package-lock.json',
    'firebase.json',
    'firestore.rules',
    'specs/seguridad.md',
    'specs/patrones/permisos-modulares.md',
    'specs/trazabilidad.json',
    'specs/desconocido.md',
    'README.md.ts',
    'README.md\nfile.ts',
    'specs/auditorias/../secretos.md',
  ]) {
    assert.equal(parseChanges(record(path))[0].allowed, false, path);
  }
  for (const raw of [
    record('README.md', 'T', '100644 120000'),
    record('README.md', 'M', '100644 100755'),
    record('README.md', 'M', '100644 100644', '-\t-'),
  ])
    assert.equal(parseChanges(raw)[0].allowed, false);
  assert.throws(() => parseChanges(record('README.md').slice(0, -1)));
  assert.throws(() => parseChanges(record('README.md').replace('1\t1\tREADME', '1\t1\tother')));
});

test('CAL-010 los dos extremos de un renombramiento y el diff completo de un push cuentan', async () => {
  git('mv', 'README.md', 'old.md');
  const moved = save(merged);
  const change = await result(push(merged, moved));
  assert.equal(change.mode, 'integral');
  assert.deepEqual(
    change.files.map(({ status, path }) => [status, path]),
    [
      ['D', 'README.md'],
      ['A', 'old.md'],
    ],
  );
  git('mv', 'old.md', 'README.md');
  const restored = save(moved);
  assert.equal((await result(push(moved, restored))).mode, 'integral');
  git('rm', '-q', 'README.md');
  const removed = save(restored);
  assert.equal((await result(push(restored, removed))).mode, 'documental');
  git('rm', '-q', 'app.ts');
  const code = save(removed);
  assert.equal((await result(push(removed, code))).mode, 'integral');
  write('README.md', 'C');
  const mixed = save(code);
  assert.equal((await result(push(removed, mixed))).mode, 'integral');
  assert.equal((await result(push(code, mixed))).mode, 'documental');
  assert.equal(affectedPaths(removed, root).has('app.ts'), true);
});

test('CAL-010 la combinación efectiva y el workflow también fuerzan integral', async () => {
  // La propuesta solo toca README, pero el árbol combinado incluye un cambio funcional.
  write('app.ts', 'cambio');
  const sha = save(base, docs);
  const event = { ...pr('desarrollo'), sha };
  assert.equal((await result(event)).mode, 'integral');
  const file = '.github/workflows/ci.yml';
  const blob = git('hash-object', '-w', 'app.ts');
  git('update-index', '--add', '--cacheinfo', '100644,' + blob + ',' + file);
  const workflow = git('commit-tree', git('write-tree'), '-p', sha, '-m', 'workflow');
  git('update-ref', 'HEAD', workflow);
  const decision = await result(push(sha, workflow));
  assert.equal(decision.mode, 'integral');
  assert.deepEqual(
    decision.files.map((item) => item.path),
    [file],
  );
});

test('CAL-010 detecta código al final de un cambio de más de 300 archivos', async () => {
  git('read-tree', base);
  const blob = git('rev-parse', base + ':README.md');
  const paths = Array.from({ length: 301 }, (_, i) => 'specs/registros/registro-' + i + '.md');
  paths.push('zzz.ts');
  execFileSync('git', ['update-index', '--index-info'], {
    cwd: root,
    input: paths.map((path) => '100644 ' + blob + '\t' + path + '\n').join(''),
  });
  const head = git('commit-tree', git('write-tree'), '-p', base, '-m', 'lote');
  git('update-ref', 'HEAD', head);
  const decision = await result(push(base, head));
  assert.equal(decision.files.length, paths.length);
  assert.equal(decision.files.filter((item) => item.allowed).length, 301);
  assert.equal(decision.files.at(-1).path, 'zzz.ts');
  assert.equal(decision.mode, 'integral');
});

test('CAL-010 enlaces relativos, anclas, duplicados, referencias y bajas de destino', async () => {
  const files = {
    'README.md':
      '[A](specs/a.md#t%C3%ADtulo-1) [B](https://example.org) ' +
      '\n\n[ref][id]\n\n[id]: specs/a.md#ausente\n\n![img](perdida.png)\n\n~~~\n[x](ejemplo.md)\n~~~',
    'specs/a.md': '# Título\n\n# Título\n\n[volver](/README.md)',
  };
  const report = await checkLinks(Object.keys(files), (file) => files[file]);
  assert.equal(report.checked, 4);
  assert.equal(report.errors.length, 2);
  const anchor = report.errors.find((e) => e.target === 'specs/a.md');
  assert.equal(blocks(anchor, new Set(['specs/a.md'])), true);
  assert.equal(blocks(anchor, new Set(['README.md'])), true);
  assert.equal(blocks(anchor, null), true);
  assert.equal(blocks(anchor, new Set(['specs/calidad/spec.md'])), false);
});
