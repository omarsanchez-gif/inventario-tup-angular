// Local logs only. Emit CSV on stdout. Pass the same directory for both cuts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sizes } from './scale-3-7.mjs';

const folder = process.argv[2];
assert.ok(folder, 'Expected path to the ten before-*.log and ten final-*.log files');
function parse(cut, scenario) {
  const file = readFileSync(join(folder, cut + '-' + scenario + '.log'));
  const contents = file.toString(file[0] === 255 ? 'utf16le' : 'utf8');
  const events = contents
    .split(/\r?\n/)
    .filter((l) => l.startsWith('SCALE '))
    .map((l) => JSON.parse(l.slice(6)));
  const event = (name) => {
    const matches = events.filter((e) => e.step === name && e.scenario === scenario);
    assert.equal(matches.length, 1, scenario + ' ' + name);
    return matches[0];
  };
  const done = event('passed');
  assert.deepEqual([done.models, done.assets], sizes[Number(scenario[0]) - 1]);
  const observations = event('probe').observations.sort((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  );
  assert.equal(new Set(observations.map((o) => o.name)).size, 23);
  assert.equal(observations.length, 23);
  return {
    done,
    observations,
    photos: event('photos'),
    selectors: event('selectors'),
    custody: event('custody'),
  };
}
const fields = ['ms', 'docs', 'rpc', 'bytes', 'aggregates', 'counted', 'empty'];
const names = (cut) =>
  [...fields, 'assetsRead', 'modelsRead', 'rssMiB', 'elapsedMs', 'selectorsMs'].map(
    (k) => cut + '_' + k,
  );
function values(s, o) {
  return [
    ...fields.map((k) => o[k]),
    o.by.activos ?? 0,
    o.by.modelos_activos ?? 0,
    s.done.nodeMaxRssMiB,
    s.done.ms,
    s.selectors.ms,
  ];
}
const rows = [
  ['scenario', 'operation', 'total', 'signature', ...names('before'), ...names('after')],
];
for (let i = 1; i <= 5; i++)
  for (const mode of ['E', 'C']) {
    const scenario = i + mode;
    const a = parse('before', scenario),
      b = parse('final', scenario);
    assert.deepEqual(a.photos, b.photos);
    for (const k of ['available', 'assigned', 'archived', 'distribution'])
      assert.deepEqual(a.done[k], b.done[k]);
    for (const k of ['createSteps', 'editSteps', 'counts'])
      assert.deepEqual(a.selectors[k], b.selectors[k]);
    for (const k of ['history', 'operations', 'version']) assert.equal(a.custody[k], b.custody[k]);
    for (const [n, o] of a.observations.entries()) {
      const p = b.observations[n];
      for (const k of ['name', 'total', 'signature'])
        assert.equal(o[k], p[k], scenario + ' ' + o.name + ' ' + k);
      if (o.name === 'warm') assert.ok(!p.by.activos || p.by.activos <= 25);
      if (o.name === 'foreign') assert.equal(p.total, 0);
      rows.push([scenario, o.name, o.total, o.signature, ...values(a, o), ...values(b, p)]);
    }
  }
console.log(rows.map((r) => r.join(',')).join('\n'));
