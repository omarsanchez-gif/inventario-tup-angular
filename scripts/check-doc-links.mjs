import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parsers } from 'prettier/plugins/markdown';

function headingText(node) {
  if (node.type === 'html') return '';
  return node.value ?? node.children?.map(headingText).join('') ?? '';
}

function inspect(node, anchors, links) {
  if (node.type === 'heading') {
    const slug = headingText(node)
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N} _-]/gu, '')
      .replaceAll(' ', '-');
    let id = slug;
    for (let n = 1; anchors.has(id); n++) id = slug + '-' + n;
    anchors.add(id);
  }
  if (['definition', 'link', 'image'].includes(node.type)) {
    const url = node.url;
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(url))
      links.push({ url, line: node.position.start.line });
  }
  for (const child of node.children ?? []) inspect(child, anchors, links);
}

export async function checkLinks(files, read) {
  const documents = new Map();
  const targets = new Set(files);
  for (const file of files) {
    for (let dir = posix.dirname(file); dir !== '.'; dir = posix.dirname(dir)) targets.add(dir);
    if (!/^(?:README|AGENTS|specs\/.*)\.md$/u.test(file)) continue;
    const anchors = new Set();
    const links = [];
    inspect(await parsers.markdown.parse(read(file)), anchors, links);
    documents.set(file, { anchors, links });
  }
  const errors = [];
  let checked = 0;
  for (const [source, { links }] of documents) {
    for (const { url, line } of links) {
      checked++;
      const location = source + ':' + line + ' → ' + JSON.stringify(url);
      let target = source;
      const invalid = (reason) =>
        errors.push({ source, target, message: location + ' (' + reason + ')' });
      try {
        const [path, fragment] = url.split('#', 2);
        const relative = decodeURIComponent(path.split('?')[0]);
        target = relative
          ? posix
              .join(relative.startsWith('/') ? '.' : posix.dirname(source), relative)
              .replace(/\/$/u, '')
          : source;
        if (!targets.has(target)) invalid('destino inexistente');
        else if (
          fragment &&
          documents.has(target) &&
          !documents.get(target).anchors.has(decodeURIComponent(fragment))
        ) {
          invalid('encabezado inexistente');
        }
      } catch (error) {
        if (!(error instanceof URIError)) throw error;
        invalid('URL inválida');
      }
    }
  }
  return { checked, errors };
}

// Un enlace roto heredado solo es informativo si ninguno de sus extremos cambió.
// Sin una base comprobable se exige que todos los enlaces sean válidos.
export function affectedPaths(base, cwd) {
  if (!/^[a-f0-9]{40}$/u.test(base ?? '')) return null;
  try {
    const paths = execFileSync(
      'git',
      ['diff', '--no-renames', '--name-only', '-z', base, 'HEAD', '--'],
      { cwd, encoding: 'utf8' },
    );
    const changed = new Set(paths.split('\0').filter(Boolean));
    for (const file of changed) changed.add(posix.dirname(file));
    return changed;
  } catch {
    return null;
  }
}

export function blocks({ source, target }, changed) {
  return !changed || changed.has(source) || changed.has(target);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const { checked, errors } = await checkLinks(files, (file) => readFileSync(file, 'utf8'));
  const changed = affectedPaths(process.env.CI_BASE_SHA, process.cwd());
  console.log('Enlaces internos comprobados', checked);
  for (const error of errors) {
    const message = JSON.stringify(error.message).replaceAll('#', '%23');
    if (blocks(error, changed)) {
      console.error('Enlace inválido', message);
      process.exitCode = 1;
    } else {
      console.warn('::warning::Enlace heredado sin cambios en origen ni destino ' + message);
    }
  }
}
