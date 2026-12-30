import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digest, sha } from './core.mjs';
import { PhotoLab, photoCut, reconcilePhotos } from './fotografias.mjs';

const row = {
  id: 'equipo',
  nombre: 'ejemplo',
  modeloNo: null,
  categoriaId: 'c',
  fabricanteId: 'f',
  imagen: null,
  updated: 'instantanea',
};
const s = { id: 9, deleted: false, image: 'origen.png' };
const link = {
  id: row.id,
  sourceIds: [9],
  categoryId: 'c',
  brandId: 'f',
  name: 'ejemplo',
  number: null,
};
const payload = {
  native: Buffer.from('nativo'),
  original: Buffer.from('web'),
  thumbnail: Buffer.from('mini'),
};
const meta = {
  id: sha(payload.native),
  format: 'png',
  w: 8,
  h: 8,
  bytes: 6,
  state: 'ok',
  web: { sha: sha(payload.original), bytes: 3 },
  thumb: { sha: sha(payload.thumbnail), bytes: 4 },
};
const file = { ...meta, owner: 'models', name: s.image };
const [chosen] = reconcilePhotos([row], [link], [s], [file]);
const plan = { id: row.id, base: chosen.base, cut: photoCut(chosen, meta) };
const start = (checkpoint, allow = () => true) => new PhotoLab([row], [plan], allow, checkpoint);
const verify = async (e) => e.manifest.ownerId === row.id && Object.keys(e.parts).length === 3;
const go = (lab, opts = {}, bytes = payload) => lab.run(row.id, bytes, { verify, ...opts });
test('Exige clase y ruta exactas, sin promover una individual', () => {
  for (const wrong of [
    { ...file, owner: 'assets' },
    { ...file, name: 'Origen.png' },
    { ...file, state: 'revisar' },
  ]) {
    const [r] = reconcilePhotos([row], [link], [s], [wrong]);
    assert.equal(r.state, 'revisar');
    assert.throws(() => photoCut(r, meta));
  }
});
test('Preserva versión existente y rechaza relación distinta, baja y duplicados', () => {
  const prev = { ...row, imagen: 'vigente' };
  assert.equal(reconcilePhotos([prev], [link], [s], [file])[0].state, 'protegida');
  for (const args of [
    [[row, row], [link], [s], [file]],
    [[row], [link], [{ ...s, deleted: true }], [file]],
    [[row], [link], [s], [file, file]],
    [[row], [{ ...link, brandId: 'otro' }], [s], [file]],
  ])
    assert.throws(() => reconcilePhotos(...args));
});
test('Una consolidación no escoge entre dos contenidos. Un desglose no hereda automáticamente', () => {
  const two = { ...s, id: 10, image: 'otra.jpg' };
  const join = (id) =>
    reconcilePhotos(
      [row],
      [{ ...link, sourceIds: [9, 10] }],
      [s, two],
      [file, { ...file, name: two.image, id }],
    )[0].state;
  assert.equal(join(file.id), 'candidata');
  assert.equal(join(sha('otro')), 'conflicto');
  assert.ok(
    reconcilePhotos([row, { ...row, id: 'b' }], [link, { ...link, id: 'b' }], [s], [file]).every(
      (r) => r.state === 'conflicto',
    ),
  );
});
for (const kind of ['native', 'original', 'thumbnail', 'before', 'after']) {
  test('Recupera sin rehacer ni mezclar generaciones tras corte en ' + kind, async () => {
    const lab = start();
    await assert.rejects(go(lab, { interrupt: kind }), /Interrupción|Acuse/);
    const cp = lab.checkpoint();
    assert.equal(Boolean(cp.records.get(row.id).imagen), kind === 'after');
    const resumed = start(cp);
    assert.equal(await go(resumed), kind === 'after' ? 'sin-cambios' : 'creada');
    const once = resumed.checkpoint();
    assert.equal(once.sequence, 3);
    assert.equal(await go(resumed), 'sin-cambios');
    assert.deepEqual(resumed.checkpoint(), once);
    resumed.rollback(() => false);
    assert.deepEqual(resumed.checkpoint().records.get(row.id), row);
  });
}
test('No publica sin verificar, con denegación inicial o tras revocación', async () => {
  let ok = false;
  const lab = start(undefined, () => ok);
  await assert.rejects(go(lab), /Acceso/);
  ok = true;
  await assert.rejects(go(lab, { verify: async () => false }), /terna/);
  await assert.rejects(
    go(lab, {
      verify: async () => {
        ok = false;
        return true;
      },
    }),
    /revocado/,
  );
  assert.equal(lab.checkpoint().records.get(row.id).imagen, null);
});
test('Dos intentos simultáneos tienen un único ganador', async () => {
  const lab = start();
  const r = await Promise.allSettled([go(lab), go(lab)]);
  assert.deepEqual(
    r.map((x) => x.status),
    ['fulfilled', 'rejected'],
  );
  assert.match(r[1].reason.message, /curso/);
  assert.equal(lab.checkpoint().sequence, 3);
});
test('Bloquea partes cambiadas, nueva referencia y acuse adulterado', async () => {
  const lab = start();
  await assert.rejects(go(lab, {}, { ...payload, thumbnail: payload.original }), /inconsistente/);
  await go(lab);
  const cp = lab.checkpoint();
  assert.throws(() => lab.rollback(() => true), /bloqueado/);
  assert.deepEqual(lab.checkpoint(), cp);
  cp.work.get(row.id).parts.original.bytes[0] ^= 1;
  assert.throws(() => start(cp), /inconsistente/);
  const altered = lab.checkpoint();
  altered.records.get(row.id).updated = 'cambio';
  assert.throws(() => start(altered), /alterado/);
  const wrong = lab.checkpoint();
  wrong.work.get(row.id).parts.native.generation = '20';
  assert.throws(() => start(wrong), /ajena/);
  assert.equal(digest(row), chosen.base);
});
test('No abre un lote sobre un modelo protegido ni restaura dos partes con la misma generación', async () => {
  const altered = { ...row, imagen: 'otra' };
  assert.throws(
    () => new PhotoLab([altered], [{ ...plan, base: digest(altered) }], () => true),
    /protegido/,
  );
  const lab = start();
  await go(lab);
  let cp = lab.checkpoint();
  let e = cp.work.get(row.id);
  e.parts.original.generation = e.parts.native.generation;
  assert.throws(() => start(cp), /ajena/);
});
test('La elección de una foto consolidada exige el conjunto aprobado y conserva las fuentes', async () => {
  const { choosePhoto } = await import('./fotografias.mjs');
  const other = { ...s, id: 11, image: 'b.png' },
    second = { ...file, id: sha('segunda'), name: other.image };
  const all = [s, other],
    files = [file, second];
  const [r] = reconcilePhotos([row], [{ ...link, sourceIds: [s.id, other.id] }], all, files);
  const d = {
    id: row.id,
    base: r.base,
    source: s.id,
    hash: file.id,
    alternatives: digest([
      { id: s.id, hash: file.id },
      { id: 11, hash: second.id },
    ]),
  };
  const selected = choosePhoto(r, d, all, files);
  assert.deepEqual(selected.refs, [9]);
  assert.deepEqual(selected.ids, [9, 11]);
  assert.equal(r.state, 'conflicto');
  for (const change of [
    { base: 'otro' },
    { source: 11 },
    { id: 'otro' },
    { alternatives: 'modificada' },
  ])
    assert.throws(() => choosePhoto(r, { ...d, ...change }, all, files));
});

test('El control de fotografía rechaza autorización incompleta, plazos vencidos y presupuesto insuficiente', async () => {
  const { photoWindow } = await import('./incorporar-fotografias.mjs');
  const seal = sha('demo'),
    end = '2026-01-01T14:00:00.000Z';
  const params = {
    seal,
    approval: { fingerprint: seal, exclusive: true, target: 'inventario-stg', maxMXN: 1 },
    compatibility: { verified: true, protected: true, end, fingerprint: seal },
    now: Date.parse(end),
    spent: 0.1,
    remaining: 0.7,
  };
  assert.equal(photoWindow(params).end, '2026-01-01T15:30:00.000Z');
  for (const bad of [
    { approval: null },
    { approval: { ...params.approval, target: 'otro' } },
    { compatibility: null },
    { compatibility: { ...params.compatibility, protected: false } },
    { now: params.now - 1 },
    { now: params.now + 5400000 },
    { seal: 'otro' },
    { spent: 0.21 },
    { remaining: NaN },
  ])
    assert.throws(() => photoWindow({ ...params, ...bad }));
});
test('El coordinador protege el orden de lotes y detiene el siguiente par si hay un fallo', async () => {
  const { verifyPhotoPlan, applyPhotoBatch, checkedBytes } =
    await import('./incorporar-fotografias.mjs');
  const plans = [plan],
    batch = { n: 1, size: 1, hash: digest(plans), ids: [plan.id] },
    lot = { fingerprint: batch.hash, plans, batches: [batch] };
  verifyPhotoPlan(lot, lot.fingerprint);
  for (const bad of [{ n: 2 }, { size: 0 }, { ids: ['z'] }, { hash: 'error' }])
    assert.throws(() =>
      verifyPhotoPlan({ ...lot, batches: [{ ...batch, ...bad }] }, lot.fingerprint),
    );
  assert.throws(() => checkedBytes(plan.cut, 'native', payload.original));
  let count = 0,
    points = 0;
  const list = [1, 2, 3, 4];
  await assert.rejects(
    applyPhotoBatch(
      { size: 4, hash: digest(list) },
      list,
      async (n) => {
        count++;
        if (n === 1) throw Error('fallo');
      },
      () => points++,
    ),
    /fallo/,
  );
  assert.equal(count, 2);
  assert.equal(points, 0);
});
