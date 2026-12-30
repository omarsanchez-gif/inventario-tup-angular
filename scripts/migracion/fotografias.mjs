// Ensayo local. Sin SDK, credenciales ni adaptador de escritura remota.
import { check, digest, sha } from './core.mjs';

const kinds = ['native', 'original', 'thumbnail'];
const validId = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
const hashPattern = /^[a-f0-9]{64}$/;
function unique(values) {
  const map = new Map(values.map((x) => [x.id, x]));
  check(map.size === values.length, 'Identificador repetido');
  return map;
}

// La clave del archivo incluye su clase. No se infieren vínculos por marca o nombre.
export function reconcilePhotos(destinations, links, sources, files) {
  const destination = unique(destinations),
    source = unique(sources),
    linked = unique(links);
  const index = new Map(files.filter((f) => f.owner === 'models').map((f) => [f.name, f]));
  check(index.size === files.filter((f) => f.owner === 'models').length, 'Ruta repetida');
  const used = new Map();
  for (const l of links) {
    check(
      destination.has(l.id) &&
        l.sourceIds.length &&
        new Set(l.sourceIds).size === l.sourceIds.length,
      'Vínculo incompleto',
    );
    for (const id of l.sourceIds) {
      check(source.has(id) && !source.get(id).deleted, 'Origen inexistente o histórico');
      used.set(id, 1 + (used.get(id) ?? 0));
    }
  }
  return destinations.map((d) => {
    check(validId(d.id) && d.updated && Object.hasOwn(d, 'imagen'), 'Corte incompleto');
    const link = linked.get(d.id);
    if (link)
      check(
        d.nombre === link.name &&
          d.modeloNo === link.number &&
          d.categoriaId === link.categoryId &&
          d.fabricanteId === link.brandId,
        'Cambio de relación',
      );
    const ids = link?.sourceIds ?? [];
    const refs = ids
      .filter((id) => source.get(id).image)
      .map((id) => ({ id, file: index.get(source.get(id).image) }));
    const hashes = [...new Set(refs.map((r) => r.file?.id).filter(Boolean))].sort();
    const state =
      d.imagen != null
        ? 'protegida'
        : !link
          ? 'preexistente'
          : !refs.length
            ? 'sin-foto'
            : refs.some((r) => !r.file || !hashPattern.test(r.file.id) || r.file.state !== 'ok')
              ? 'revisar'
              : hashes.length !== 1 || refs.some((r) => used.get(r.id) !== 1)
                ? 'conflicto'
                : 'candidata';
    return { id: d.id, base: digest(d), state, ids, refs: refs.map((r) => r.id), hashes };
  });
}

export function photoCut(row, meta) {
  check(
    row.state === 'candidata' &&
      validId(row.id) &&
      row.hashes.length === 1 &&
      row.hashes[0] === meta.id &&
      meta.state === 'ok' &&
      row.refs.length,
    'Sin foto única',
  );
  const sourceRef = digest({ ids: row.refs, owner: 'modelo', native: meta.id });
  const version = digest([row.id, row.base, sourceRef, 'webp-1', meta.web.sha, meta.thumb.sha]);
  return {
    owner: 'modelo',
    ownerId: row.id,
    sourceRef,
    version,
    storageLayout: 'versioned-v2',
    transform: 'webp-1',
    status: 'ready',
    contentType: 'image/webp',
    nativeType: 'image/' + meta.format,
    width: meta.w,
    height: meta.h,
    nativeSha256: meta.id,
    sha256: meta.web.sha,
    thumbnailSha256: meta.thumb.sha,
    nativeSize: meta.bytes,
    originalSize: meta.web.bytes,
    thumbnailSize: meta.thumb.bytes,
  };
}

function validatePart(cut, kind, bytes) {
  const hash = kind === 'original' ? cut.sha256 : cut[kind + 'Sha256'];
  check(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      bytes.length === cut[kind + 'Size'] &&
      sha(bytes) === hash,
    'Parte inconsistente',
  );
}

// Cada estado es un punto de control privado, restaurable sin conexiones.
export class PhotoLab {
  #db;
  #allowed;
  #inFlight = new Set();
  #baseline;
  #plans;
  constructor(destinations, plans, allowed, checkpoint) {
    this.#baseline = unique(structuredClone(destinations));
    this.#plans = unique(structuredClone(plans));
    for (const p of plans) {
      const base = this.#baseline.get(p.id),
        m = p.cut;
      check(
        base &&
          base.imagen === null &&
          p.base === digest(base) &&
          validId(p.id) &&
          m.owner === 'modelo' &&
          m.ownerId === p.id &&
          m.transform === 'webp-1' &&
          m.storageLayout === 'versioned-v2' &&
          m.status === 'ready' &&
          hashPattern.test(m.sourceRef) &&
          m.version ===
            digest([p.id, p.base, m.sourceRef, m.transform, m.sha256, m.thumbnailSha256]),
        'Plan ajeno o destino protegido',
      );
    }
    this.#allowed = allowed;
    this.#db = checkpoint
      ? structuredClone(checkpoint)
      : { sequence: 0, records: unique(structuredClone(destinations)), work: new Map() };
    this.#validate();
  }
  #validate() {
    const { records, work, sequence } = this.#db;
    check(
      records.size === this.#baseline.size && Number.isSafeInteger(sequence) && sequence >= 0,
      'Corte incompleto',
    );
    for (const [id, d] of this.#baseline) {
      const entry = work.get(id);
      const expected = entry?.ready ? { ...d, imagen: entry.manifest } : d;
      check(digest(records.get(id)) === digest(expected), 'Destino alterado');
    }
    const generations = new Set();
    for (const [id, e] of work) {
      const p = this.#plans.get(id);
      check(
        p && e.plan === digest(p) && p.base === digest(this.#baseline.get(id)),
        'Plan alterado',
      );
      const manifest = { ...p.cut };
      for (const [k, part] of Object.entries(e.parts)) {
        check(
          kinds.includes(k) &&
            !generations.has(part.generation) &&
            /^[1-9][0-9]*$/.test(part.generation) &&
            Number(part.generation) <= sequence,
          'Generación ajena',
        );
        generations.add(part.generation);
        validatePart(p.cut, k, Buffer.from(part.bytes));
        manifest[k + 'Generation'] = part.generation;
      }
      check(
        digest(e.manifest) === digest(manifest) && (!e.ready || kinds.every((k) => e.parts[k])),
        'Manifiesto alterado',
      );
    }
  }
  checkpoint() {
    this.#validate();
    return structuredClone(this.#db);
  }
  async run(id, bytes, { interrupt, verify } = {}) {
    const plan = this.#plans.get(id),
      record = this.#db.records.get(id);
    check(
      this.#allowed(id) &&
        validId(id) &&
        plan &&
        plan.cut.owner === 'modelo' &&
        plan.cut.ownerId === id &&
        typeof verify === 'function',
      'Acceso o titular inválido',
    );
    check(!this.#inFlight.has(id), 'Operación en curso');
    const base = this.#baseline.get(id);
    check(base && base.imagen === null && plan.base === digest(base), 'Destino protegido');
    const { work } = this.#db;
    const e = work.get(id) ?? {
      plan: digest(plan),
      ready: false,
      manifest: { ...plan.cut },
      parts: {},
    };
    check(e.plan === digest(plan), 'Versión distinta');
    for (const k of kinds) validatePart(plan.cut, k, bytes[k]);
    this.#inFlight.add(id);
    try {
      if (!e.ready) {
        check(digest(record) === plan.base, 'Destino alterado');
        work.set(id, e);
        for (const kind of kinds) {
          if (e.parts[kind]) continue;
          const generation = String(++this.#db.sequence);
          e.parts[kind] = { generation, bytes: Buffer.from(bytes[kind]) };
          e.manifest[kind + 'Generation'] = generation;
          if (interrupt === kind) throw Error('Interrupción');
        }
      }
      check((await verify(structuredClone(e))) === true, 'No se acreditó la terna');
      check(this.#allowed(id), 'Acceso revocado');
      if (e.ready) return 'sin-cambios';
      check(digest(record) === plan.base, 'Destino alterado');
      if (interrupt === 'before') throw Error('Interrupción');
      record.imagen = structuredClone(e.manifest);
      e.ready = true;
      if (interrupt === 'after') throw Error('Acuse perdido');
      return 'creada';
    } finally {
      this.#inFlight.delete(id);
    }
  }
  rollback(referenced) {
    check(!this.#inFlight.size, 'Operación en curso');
    this.#validate();
    for (const [id, e] of this.#db.work)
      check(this.#allowed(id) && referenced(id, e.manifest.version) === false, 'Retorno bloqueado');
    this.#db.records = structuredClone(this.#baseline);
    this.#db.work.clear();
  }
}
// Una decisión se vincula a su ficha, revisión y alternativas exactas.
export function choosePhoto(row, decision, sources, files) {
  const src = unique(sources);
  const variants = row.refs.map((id) => {
    const item = src.get(id);
    const matches = files.filter((f) => f.owner === 'models' && f.name === item?.image);
    check(
      item && !item.deleted && matches.length === 1 && matches[0].state === 'ok',
      'Fuente dudosa',
    );
    return { id, hash: matches[0].id };
  });
  const found = variants.find((x) => x.id === decision.source);
  check(
    row.state === 'conflicto' &&
      row.hashes.length > 1 &&
      row.id === decision.id &&
      row.base === decision.base &&
      digest(variants) === decision.alternatives &&
      found &&
      found.hash === decision.hash &&
      digest([...new Set(variants.map((x) => x.hash))].sort()) === digest(row.hashes),
    'Decisión sin correspondencia',
  );
  return { ...row, state: 'candidata', refs: [found.id], hashes: [found.hash] };
}
