// Coordinador independiente de transporte. El llamador aporta conexiones con alcance limitado.
import { check, digest, sha } from './core.mjs';
export const variants = ['native', 'original', 'thumbnail'];
export function verifyPhotoPlan(lot, expected) {
  const { plans, batches } = lot;
  check(
    expected === lot.fingerprint && expected === digest(plans) && plans.length > 0,
    'Huella de contenido distinta',
  );
  check(
    new Set(plans.map((v) => v.id)).size === plans.length &&
      new Set(plans.map((v) => v.cut.version)).size === plans.length,
    'Titular repetido',
  );
  let off = 0;
  for (const [i, b] of batches.entries()) {
    const part = plans.slice(off, off + b.size);
    check(
      b.n === i + 1 &&
        Number.isInteger(b.size) &&
        b.size > 0 &&
        b.size <= 25 &&
        part.length === b.size &&
        digest(part) === b.hash &&
        digest(b.ids) === digest(part.map((v) => v.id)),
      'Grupo alterado',
    );
    off += b.size;
  }
  check(off === plans.length, 'Cobertura de grupos');
  for (const { id, base, cut: c } of plans) {
    check(
      /^[A-Za-z0-9_-]{1,128}$/.test(id) &&
        id === c.ownerId &&
        c.owner === 'modelo' &&
        c.status === 'ready' &&
        c.storageLayout === 'versioned-v2' &&
        c.transform === 'webp-1' &&
        c.contentType === 'image/webp' &&
        ['image/avif', 'image/jpeg', 'image/png', 'image/webp'].includes(c.nativeType),
      'Titular o formato distinto',
    );
    check(
      c.version === digest([id, base, c.sourceRef, c.transform, c.sha256, c.thumbnailSha256]) &&
        [base, c.sourceRef, c.nativeSha256, c.sha256, c.thumbnailSha256].every((h) =>
          /^[0-9a-f]{64}$/.test(h),
        ),
      'Versión no reproducible',
    );
  }
}
export function checkedBytes(cut, kind, buffer) {
  check(
    variants.includes(kind) &&
      Buffer.isBuffer(buffer) &&
      buffer.length === cut[kind + 'Size'] &&
      buffer.length > 0 &&
      sha(buffer) === (kind === 'original' ? cut.sha256 : cut[kind + 'Sha256']),
    'Bytes ajenos a la versión',
  );
}
export function expectedManifest(plan, actual) {
  const {
    fechaActualizacion,
    nativeGeneration,
    originalGeneration,
    thumbnailGeneration,
    ...other
  } = actual;
  check(
    digest(other) === digest(plan.cut) &&
      fechaActualizacion &&
      [nativeGeneration, originalGeneration, thumbnailGeneration].every(
        (g) => typeof g === 'string' && /^[0-9]+$/.test(g),
      ),
    'Referencia publicada distinta',
  );
}
export async function applyOnePhoto(plan, io, source, step = async () => {}) {
  const { id, cut } = plan;
  const snapshot = await io.state(plan);
  if (snapshot.image) {
    expectedManifest(plan, snapshot.image);
    check(!snapshot.pending, 'Acuse con operación pendiente');
    await io.inspect(plan, snapshot.image);
    return { id, state: 'identica', revision: snapshot.revision };
  }
  const content = await source(plan);
  for (const kind of variants) checkedBytes(cut, kind, content[kind]);
  // Persistir intención antes del primer byte. Una versión previa solo se reconoce tras cotejarla.
  let op = snapshot.pending ?? (await io.claim(plan, snapshot));
  const generations = {};
  for (const kind of variants) {
    const g = await io.stage(plan, kind, content[kind], op);
    check(typeof g === 'string' && /^[0-9]+$/.test(g), 'Generación inválida');
    generations[kind + 'Generation'] = g;
    await step(kind);
  }
  const manifest = { ...cut, ...generations };
  await io.inspect(plan, manifest);
  op = await io.ready(plan, op, generations);
  await step('lista');
  await io.publish(plan, snapshot, op, manifest);
  await step('publicada');
  const committed = await io.state(plan);
  check(!committed.pending && committed.image, 'Falta acuse de publicación');
  expectedManifest(plan, committed.image);
  for (const k of variants)
    check(
      committed.image[k + 'Generation'] === generations[k + 'Generation'],
      'Generación diferente tras publicar',
    );
  return { id, state: 'incorporada', revision: committed.revision, version: cut.version };
}
export async function applyPhotoBatch(batch, plans, exec, writeCheckpoint, concurrency = 2) {
  check(
    digest(plans) === batch.hash && batch.size === plans.length && [1, 2].includes(concurrency),
    'Lote o concurrencia alterados',
  );
  let results = [];
  for (let i = 0; i < plans.length; i += concurrency) {
    const pair = await Promise.allSettled(plans.slice(i, i + concurrency).map(exec));
    const error = pair.find((x) => x.status === 'rejected');
    if (error) throw error.reason;
    results.push(...pair.map((x) => x.value));
  }
  await writeCheckpoint(batch, results);
  return results;
}

// Las tarifas se fijan en el manifiesto privado. El margen se aplica a lo aún no ejecutado.
export function photoWindow({ approval, seal, compatibility, now, spent, remaining }) {
  check(
    approval?.fingerprint === seal &&
      /^[a-f0-9]{64}$/.test(seal) &&
      approval?.exclusive === true &&
      approval?.target === 'inventario-stg' &&
      approval?.maxMXN === 1,
    'Sin consentimiento exacto',
  );
  check(
    compatibility?.verified === true &&
      compatibility?.fingerprint === seal &&
      compatibility?.protected === true,
    'Compatibilidad pendiente',
  );
  const start = Date.parse(compatibility.end),
    limit = start + 90 * 60000;
  check(Number.isFinite(now) && start <= now && now < limit, 'Fuera de ventana');
  check(
    Number.isFinite(spent) &&
      Number.isFinite(remaining) &&
      spent >= 0 &&
      remaining >= 0 &&
      spent + remaining <= 0.9,
    'Margen insuficiente',
  );
  return { start: new Date(start).toISOString(), end: new Date(limit).toISOString() };
}
