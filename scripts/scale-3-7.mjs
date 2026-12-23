// Shared fixtures and checks come from validate-scale-3-3.mjs. Never target a remote project.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inventoryCursorKey } from '../functions/lib/inventory-page-cache.js';
import { resolvePhotos } from '../functions/lib/inventory-photo-resolver.js';

export const sizes = [
  [736, 7000],
  [1500, 10000],
  [2000, 15000],
  [3000, 20000],
  [5000, 30000],
];
export function scaleSize(scenario) {
  assert.match(scenario, /^[1-5][EC]$/);
  const [m, n] = sizes[Number(scenario[0]) - 1];
  return [m, n, n * (scenario.endsWith('E') ? 0.2 : 0.8)];
}

function counted(db, metric) {
  return new Proxy(db, {
    get(d, k) {
      if (k !== 'runTransaction') return Reflect.get(d, k, d);
      return (run, options) =>
        d.runTransaction(
          (tx) =>
            run(
              new Proxy(tx, {
                get(t, key) {
                  if (key === 'get' || key === 'getAll')
                    return async (...args) => {
                      const value = await t[key](...args);
                      metric.rpc++;
                      const docs = Array.isArray(value)
                        ? value
                        : (value.docs ?? (value.ref ? [value] : null));
                      if (!docs) {
                        metric.aggregates++;
                        metric.counted += Number(value.data().count);
                        return value;
                      }
                      metric.docs += docs.length;
                      if (!docs.length) metric.empty++;
                      for (const doc of docs) {
                        const group = doc.ref.parent.id;
                        metric.by[group] = (metric.by[group] ?? 0) + 1;
                      }
                      return value;
                    };
                  return typeof t[key] === 'function' ? t[key].bind(t) : t[key];
                },
              }),
            ),
          options,
        );
    },
  });
}
const duration = (t) => Math.round((performance.now() - t) * 10) / 10;
const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
const bytes = (v) => Buffer.byteLength(JSON.stringify(v));
async function photos(record) {
  const sharp = (await import('sharp')).default;
  const image = await sharp({
    create: { width: 256, height: 192, channels: 3, background: '#5981b3' },
  })
    .webp()
    .toBuffer();
  const sha = createHash('sha256').update(image).digest('hex');
  const common = { version: 'v1', storageLayout: 'versioned-v2' };
  const mixed = Array.from({ length: 10 }, (_, i) => ({
    id: 'a' + i,
    model: i < 8 ? 'same' : 'missing',
    key: 'k' + i,
    ...(i < 8
      ? { common }
      : i === 8
        ? {
            own: {
              ...common,
              owner: 'activo',
              ownerId: 'a8',
              status: 'ready',
              thumbnailSize: image.length,
              thumbnailGeneration: '2',
              thumbnailSha256: sha,
              nativeGeneration: '1',
            },
          }
        : {}),
  }));
  const paths = [];
  const result = await resolvePhotos(
    mixed,
    async (p) => {
      paths.push(p);
      return image;
    },
    () => assert.fail('unexpected damage'),
  );
  assert.equal(result.filter((r) => r.result.state === 'valid').length, 9);
  assert.equal(result[8].individual, true);
  assert.equal(result[9].result.state, 'absent');
  assert.equal(paths.length, 2);
  assert.ok(paths.every((p) => p.endsWith('/thumbnail.webp')));
  record('photos', { reads: paths.length, bytes: image.length * paths.length, defaults: 1 });
}

export async function measure({
  db,
  list,
  admin,
  limited,
  rows,
  operator,
  areas,
  record,
  models,
  assets,
  detail,
}) {
  const profile = await db.doc('usuarios/' + admin.uid).get();
  const active = rows.filter((r) => !r.archived),
    local = active.filter((r) => r.zone === 0),
    historic = rows.filter((r) => r.archived);
  const observations = [];
  const probe = async (name, expected, request = {}, who = admin, offset = 0) => {
    const metric = { name, docs: 0, rpc: 0, aggregates: 0, counted: 0, empty: 0, by: {} };
    if (offset) {
      const last = expected[offset - 1],
        position = [last.placa.toLowerCase(), last.id];
      request = {
        ...request,
        cursor: [
          ...position,
          inventoryCursorKey(
            profile,
            [],
            [
              admin.uid,
              admin.role,
              request.view ?? 'activo',
              undefined,
              'todos',
              '',
              25,
              undefined,
              position,
            ],
          ),
        ],
      };
    }
    const started = performance.now();
    const page = await list(request, who, counted(db, metric));
    metric.ms = duration(started);
    assert.equal(page.total, expected.length, name);
    const items = page.items.map((r) => r.id);
    assert.deepEqual(
      items,
      expected.slice(offset, offset + 25).map((r) => r.id),
      name,
    );
    assert.equal(Boolean(page.next), offset + 25 < expected.length, name);
    observations.push({
      ...metric,
      bytes: bytes(page),
      total: page.total,
      signature: hash([items.map((id) => (id === rows.at(-1).id ? 'last' : id)), page.total]),
    });
    return page;
  };
  const subset = local.filter((r) => r.marker);
  const area = { areaId: areas[0], search: 'faro' };
  await probe('cold', subset, area, limited);
  await probe('warm', subset, { ...area, search: 'FÁRO' }, limited);
  await probe('repeat', subset, area, limited);
  await Promise.all(
    [1, 2].map((i) =>
      probe(
        'concurrent' + i,
        local.filter((r) => r.assigned),
        { areaId: areas[0], search: 'custodio' },
        limited,
      ),
    ),
  );
  await probe(
    'admin',
    active.filter((r) => r.marker),
    { search: 'faro' },
  );
  await probe(
    'adminAgain',
    active.filter((r) => r.marker),
    { search: 'FÁRO' },
  );
  await probe('negative', [], { search: 'zzz-never' });
  await probe(
    'history',
    historic.filter((r) => r.marker),
    { search: 'faro', view: 'historico' },
  );
  await probe(
    'model',
    local.filter((r) => Number(r.placa.slice(1)) % models < 2),
    { search: 'serie 00000', areaId: areas[0] },
    limited,
  );
  await probe('location', local, { search: 'zona 0 utilizable', areaId: areas[0] }, limited);
  const foreign = active.find((r) => r.zone === 1);
  await probe('foreign', [], { search: foreign.placa }, limited);
  await assert.rejects(detail(foreign.id, limited), { code: 'not-found' });
  await probe('plate', local.slice(0, 1), { search: local[0].placa, areaId: areas[0] }, limited);
  await probe(
    'prefix',
    local.slice(0, 1),
    { search: local[0].placa, field: 'placa', areaId: areas[0] },
    limited,
  );
  await probe('scoped', local, {}, limited);
  await operator.update({ areaIds: [] });
  await probe('noareas', [], {}, limited);
  await probe('revokedScope', [], area, limited);
  await operator.update({ activo: false });
  await assert.rejects(list({}, limited), { code: 'permission-denied' });
  await operator.update({ activo: true, areaIds: [areas[0]] });
  for (const [view, expected] of [
    ['activo', active],
    ['historico', historic],
  ]) {
    const first = await probe(view + 'First', expected, { view });
    const second = await list({ view, cursor: first.next });
    assert.deepEqual(
      second.items.map((r) => r.id),
      expected.slice(25, 50).map((r) => r.id),
    );
    await probe(view + 'Mid', expected, { view }, admin, 25 * Math.floor(expected.length / 50));
    await probe(
      view + 'Last',
      expected,
      { view },
      admin,
      25 * Math.floor((expected.length - 1) / 25),
    );
  }
  // Exhaustive membership oracle independent of the page cache, over a fixed cut.
  const all = await db
    .collection('activos')
    .orderBy('placaClave')
    .select('areaId', 'tipoEstado', 'asignado', 'placaClave')
    .get();
  assert.equal(all.size, assets);
  assert.equal(new Set(all.docs.map((d) => d.id)).size, assets);
  for (const [i, d] of all.docs.entries()) {
    assert.equal(d.id, rows[i].id);
    assert.equal(d.get('areaId'), areas[rows[i].zone]);
    assert.equal(d.get('tipoEstado') === 'archived', rows[i].archived);
    assert.equal(d.get('asignado'), rows[i].assigned);
  }
  const allModels = await db
    .collection('modelos_activos')
    .orderBy('nombreNormalizado')
    .select()
    .get();
  assert.deepEqual(
    allModels.docs.map((d) => d.id),
    Array.from({ length: models }, (_, i) => 'model-' + String(i).padStart(5, '0')),
  );
  await photos(record);
  record('probe', {
    observations,
    visible: local.length,
    assigned: active.filter((r) => r.assigned).length,
    archived: historic.length,
    models,
    assets,
  });
}
