// CAL-012. Inventario reproducible sin consultar redes ni ejecutar paquetes auditados.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { posix, basename } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const inputs = new Map();
const sources = new Map();
const bundles = new Set();
const angularRoot = 'dist/inventario-tup-angular';
const builds = [
  [angularRoot, 'Angular'],
  ['dist/staging', 'Angular staging'],
];
const stats = [
  ...builds.map(([dir, label]) => [dir + '/browser-stats.json', label]),
  ...['inventory-status', 'list-inventory'].map((name) => [
    'dist/atribuciones/' + name + '.bundle.json',
    'Functions',
  ]),
];

for (const [file, target] of stats) {
  const server = target === 'Functions';
  for (const [path, output] of Object.entries(json(file).outputs)) {
    const name = target + '/' + basename(path);
    if (server) bundles.add(name);
    for (const [source, contribution] of Object.entries(output.inputs)) {
      if (!source.includes('node_modules/') || !contribution.bytesInOutput) continue;
      const normalized = posix.normalize((server ? 'functions/' : '') + source);
      const owner = normalized.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//u)?.[1];
      assert.ok(owner, source);
      if (!inputs.has(owner)) inputs.set(owner, new Set());
      inputs.get(owner).add(name);
      if (!sources.has(owner)) sources.set(owner, new Set());
      sources.get(owner).add(normalized);
    }
  }
}
assert.equal(bundles.size, 9);

const rows = [
  [
    'lock',
    'ruta',
    'nombre',
    'version',
    'procedencia',
    'licencia declarada',
    'relacion',
    'alcance en lock',
    'artefactos con bytes',
    'fuentes de avisos',
    'destino de avisos',
  ],
];
const groups = { Angular: new Map(), Functions: new Map() };
const unresolved = [];
// Los paquetes del SDK web conservan la cabecera de licencia en los módulos.
// La licencia Apache completa se toma del mismo árbol instalado.
function additionalNotices(dir, name, license) {
  const extra = new Map();
  if (name === 'firebase' || name.startsWith('@firebase/')) {
    assert.equal(license, 'Apache-2.0');
    const headers = new Set();
    for (const file of [...sources.get(dir)].sort()) {
      const source = readFileSync(file, 'utf8');
      for (const block of source.matchAll(/\/\*\*?[\s*]*@license\b[\s\S]*?\*\//gu))
        headers.add(block[0]);
    }
    assert.ok(headers.size, dir);
    extra.set('SDK · @license', [...headers].sort().join('\n'));
    extra.set(
      'Apache-2.0 · rxjs/LICENSE.txt',
      readFileSync('node_modules/rxjs/LICENSE.txt', 'utf8'),
    );
  }
  if (name === 'data-uri-to-buffer') {
    const notice = readFileSync(dir + '/README.md', 'utf8')
      .split('(The MIT License)')[1]
      ?.split('[rfc]:')[0];
    assert.ok(notice?.includes('SOFTWARE.'), dir);
    extra.set('README.md · MIT', '(The MIT License)' + notice);
  }
  return extra;
}
const sorted = (set) => [...set].sort().join(' | ');
const excluded = new Set(['node_modules', 'test', 'tests']);
const licenseOf = (path, meta) => {
  if (meta.license) return meta.license;
  const file = path + '/package.json';
  if (!existsSync(file)) return 'revisar';
  const pkg = json(file);
  if (pkg.version !== meta.version) return 'revisar';
  const alternate = pkg.licenses?.map((l) => l.type).join(' OR ');
  return alternate ? alternate + ' (package.json, licenses)' : 'revisar';
};
const versionOf = (name, version) => name + '@' + version;
const noticeFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter(
          (file) =>
            !excluded.has(file) &&
            /^(?:licen[cs]es?|notices?|copying|copyright|third[-_ ]party)(?:[.-].*)?$/iu.test(
              file,
            ) &&
            statSync(dir + '/' + file).isFile(),
        )
        .sort()
    : [];
for (const root of ['', 'functions/']) {
  const { packages } = json(root + 'package-lock.json');
  const owners = root ? [''] : ['', 'functions'];
  for (const [dir, meta] of Object.entries(packages)) {
    if (meta.link || !dir.includes('node_modules/')) continue;
    const name = meta.name || dir.split('node_modules/').at(-1);
    const license = licenseOf(dir, meta);
    const direct = owners
      .filter((owner) => {
        const project = packages[owner];
        if (!project?.dependencies?.[name] && !project?.devDependencies?.[name]) return false;
        const nested = owner + '/node_modules/' + name;
        return dir === (owner && packages[nested] ? nested : 'node_modules/' + name);
      })
      .map((owner) => owner || 'raíz');
    const artifacts = root ? new Set() : (inputs.get(dir) ?? new Set());
    const targets = Object.keys(groups).filter((target) =>
      [...artifacts].some((a) => a.startsWith(target + '/') || a.startsWith(target + ' ')),
    );
    let docs = [];
    if (!root) {
      if (artifacts.size || direct.length || !meta.license) docs = noticeFiles(dir);
      if (artifacts.size) {
        assert.equal(json(dir + '/package.json').version, meta.version, dir);
        inputs.delete(dir);
        const extra = additionalNotices(dir, name, license);
        docs.push(...extra.keys());
        if (!docs.length) unresolved.push(dir);
        const id = versionOf(name, meta.version);
        for (const target of targets) {
          const parts = [id, meta.resolved, license];
          for (const file of docs) {
            const body = (extra.get(file) ?? readFileSync(dir + '/' + file, 'utf8'))
              .replace(/^\uFEFF/u, '')
              .replace(/\r\n?/gu, '\n')
              .split('\n')
              .map((l) => l.trimEnd())
              .join('\n')
              .trimEnd();
            assert.ok(!body.includes('\u0000'), file);
            parts.push('\n' + file + '\n' + body);
          }
          if (docs.length) groups[target].set(id, parts.join('\n'));
        }
      }
    }
    rows.push([
      root || 'raíz',
      dir,
      name,
      meta.version,
      meta.resolved || 'revisar',
      license,
      direct.length ? 'directa ' + sorted(direct) : 'transitiva',
      (meta.dev ? 'desarrollo' : meta.devOptional ? 'dev u opcional' : 'ejecución') +
        (meta.optional ? ' opcional' : ''),
      sorted(artifacts),
      root
        ? 'lock independiente'
        : docs.join(' | ') ||
          (artifacts.size || direct.length ? 'revisar archivo raíz' : 'consultar paquete'),
      targets.length && !docs.length
        ? 'revisar'
        : sorted(
            targets.map((t) =>
              t === 'Angular'
                ? 'public/THIRD-PARTY-NOTICES.txt'
                : 'functions/THIRD-PARTY-NOTICES.txt',
            ),
          ),
    ]);
  }
}
assert.deepEqual([...inputs.keys()], []);
assert.deepEqual(unresolved, []);
const save = (path, body) => {
  const normalized = body.trimEnd() + '\n';
  if (process.argv.includes('--check'))
    assert.ok(
      readFileSync(path, 'utf8').replaceAll('\r\n', '\n') === normalized,
      'Regenerar ' + path,
    );
  else writeFileSync(path, normalized);
  console.log(path, createHash('sha256').update(normalized).digest('hex'));
};
for (const [name, collection] of Object.entries(groups)) {
  const path = (name === 'Angular' ? 'public' : 'functions') + '/THIRD-PARTY-NOTICES.txt';
  const content = [...collection.keys()]
    .sort()
    .map((id) => collection.get(id))
    .join('\n\n' + '='.repeat(70) + '\n\n');
  save(path, 'Third-party notices · ' + name + '\n\n' + content);
  console.log(name, collection.size);
  if (name === 'Angular' && process.argv.includes('--check'))
    for (const [dir] of builds) {
      assert.ok(readFileSync(dir + '/browser/THIRD-PARTY-NOTICES.txt').equals(readFileSync(path)));
    }
}
save(
  'specs/auditorias/atribuciones-3-8.csv',
  rows
    .map((row) => row.map((field) => '"' + String(field).replaceAll('"', '""') + '"').join(','))
    .join('\n'),
);
console.log('Paquetes por ruta', rows.length - 1, 'Sin aviso en raíz', unresolved);
