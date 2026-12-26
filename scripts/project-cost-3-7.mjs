// Conditional forecast, not billing. See the assumptions and official rates in the 3.7 dossier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Ambas revisiones de 3.9 ya incluyen la apertura unificada de 3.7.
const regression = process.argv.includes('--3-9');
const [header, ...lines] = readFileSync(
  new URL(
    regression
      ? '../specs/auditorias/mediciones-3-9.csv'
      : '../specs/auditorias/mediciones-3-7.csv',
    import.meta.url,
  ),
  'utf8',
)
  .replace(/^\uFEFF/u, '')
  .trim()
  .split(/\r?\n/u);
const keys = header.split(',');
const evidence = lines.map((line) =>
  Object.fromEntries(line.split(',').map((value, i) => [keys[i], i < 4 ? value : Number(value)])),
);
assert.equal(evidence.length, 230);
const fx = 19.964,
  days = 22,
  gib = 1024 ** 3;
const excess = (value, free, rate) => Math.max(0, value - free) * rate;
const sum = (values) => values.reduce((a, b) => a + b, 0);
const profiles = [
  // profile, active users/day, simultaneous, pages, searches, cold %, global %, thumbnail batches, catalog calls, document/agenda calls, changes, photos/day
  ['bajo', 4, 1, 4, 2, 0.15, 0.1, 2, 2, 1, 1, 1],
  ['habitual', 12, 4, 9, 6, 0.25, 0.15, 5, 4, 3, 2, 3],
  ['intensivo', 35, 12, 24, 16, 0.4, 0.25, 14, 8, 7, 5, 10],
];

function estimate(size, cut, profile) {
  const separateAreas = !regression && cut === 'before';
  const [
    label,
    users,
    concurrency,
    pages,
    searches,
    cold,
    global,
    images,
    catalog,
    agenda,
    changes,
    uploads,
  ] = profile;
  const [models, assets] = [
    [736, 7000],
    [1500, 10000],
    [2000, 15000],
    [3000, 20000],
    [5000, 30000],
  ][size - 1];
  const cases = evidence.filter((r) => r.scenario[0] === String(size));
  const field = (op, key) => {
    const pair = cases.filter((r) => r.operation === op);
    assert.equal(pair.length, 2);
    // First global search follows a scoped search in the harness. Charge a full cold start.
    return (
      sum(
        pair.map((r) => {
          const n = r[cut + '_' + key];
          return key === 'docs' && op === 'admin'
            ? n + Math.max(0, assets * 0.9 + Math.min(25, Number(r.total)) - r[cut + '_assetsRead'])
            : n;
        }),
      ) / 2
    );
  };
  const searchMetric = (key) =>
    (1 - global) *
      (cold * field('cold', key) + ((1 - cold) * (field('warm', key) + field('repeat', key))) / 2) +
    global * (cold * field('admin', key) + (1 - cold) * field('adminAgain', key));
  const pageMetric = (key) =>
    sum(['activoFirst', 'activoMid', 'activoLast', 'historicoFirst'].map((op) => field(op, key))) /
    4;
  // read operations/day. Add minimum for empty queries and separate index estimate.
  const assetReads =
    users *
    (pages * (pageMetric('docs') + pageMetric('empty')) +
      searches * (searchMetric('docs') + searchMetric('empty')));
  const readsByRoute = {
    inventory: assetReads,
    aggregates: users * pages * pageMetric('aggregates'),
    navigation: users * (2 + (separateAreas ? 8 : 0)),
    thumbnails: users * images * 32,
    catalogs: users * catalog * 75,
    documentsAndVisits: users * agenda * 150,
    mutations: users * changes * 12 + uploads * 10,
  };
  const indexes =
    (users *
      pages *
      sum(
        ['activoFirst', 'activoMid', 'activoLast', 'historicoFirst'].map((op) => {
          const n = field(op, 'counted');
          return Math.max(0, Math.ceil(n / 1000) - 1) + (n > 0 ? field(op, 'aggregates') : 0);
        }),
      )) /
    4;
  const reads = sum(Object.values(readsByRoute)) + indexes;
  const writes = users * (1 + changes * 6) + uploads * 6;
  const deletes = users * changes * 0.1 + uploads;
  const fsGiB = (assets * 12 + models * 5 + 50000) / 1024 ** 2;
  const photos = models + Math.ceil(assets * 0.1);
  const objectGiB = (photos * 1.1 * (1024 + 250 + 32) + 300 * 200) / 1024 ** 2;
  const classA = days * (uploads * 3 + users * changes * 0.1);
  const classB = days * (users * (images * 3 + agenda * 0.1) + uploads * 9);
  const calls =
    days *
    (users * (pages + searches + images + catalog + agenda + changes + (separateAreas ? 2 : 1)) +
      uploads);
  // Conservative sensitivity using local elapsed seconds and no concurrency discount.
  const cpu =
    days *
    (users *
      ((pages * pageMetric('ms')) / 1000 +
        (searches * searchMetric('ms')) / 1000 +
        (images + agenda) * 0.6 +
        (catalog + changes + (separateAreas ? 2 : 1)) * 0.3) +
      uploads * 2);
  const memory = cpu * 0.5;
  const hostingGB =
    (days *
      users *
      (1.5e6 +
        pages * pageMetric('bytes') +
        searches * searchMetric('bytes') +
        (images * 3 * 32 * 1024 * 4) / 3 +
        catalog * 40000 +
        agenda * 16000)) /
    1e9;
  const directGiB = (days * users * (agenda * 0.1 * 200 * 1024 + changes * 2000)) / gib;
  const services = {
    reads: days * excess(reads, 50000, 0.03 / 100000),
    writes: days * excess(writes, 20000, 0.09 / 100000),
    deletes: days * excess(deletes, 20000, 0.01 / 100000),
    firestore: excess(fsGiB, 1, 0.15),
    objects: excess(objectGiB, 5, 0.02),
    operations: excess(classA, 5000, 0.005 / 1000) + excess(classB, 50000, 0.0004 / 1000),
    functions:
      excess(calls, 2e6, 0.4 / 1e6) +
      excess(cpu, 180000, 0.000024) +
      excess(memory, 360000, 0.0000025),
    hosting: excess(hostingGB, Math.min(10, 0.36 * days), 0.15) + excess(0.25, 10, 0.026),
    direct: excess(directGiB, 1, 0.12),
    artifacts: excess(0.4, 0.5, 0.1),
  };
  const usd = sum(Object.values(services));
  return {
    size,
    cut,
    label,
    users,
    concurrency,
    readsByRoute,
    reads,
    monthlyReads: reads * days,
    indexes,
    writes,
    deletes,
    fsGiB,
    objectGiB,
    classA,
    classB,
    calls,
    cpu,
    memory,
    hostingGB,
    directGiB,
    services,
    usd,
    mxn: usd * fx,
  };
}

const results = [];
for (let n = 1; n <= 5; n++)
  for (const profile of profiles)
    for (const cut of ['before', 'after']) {
      const row = estimate(n, cut, profile);
      assert.ok(Number.isFinite(row.usd) && row.usd >= 0);
      results.push(row);
    }
console.log(JSON.stringify(results, null, 2));
