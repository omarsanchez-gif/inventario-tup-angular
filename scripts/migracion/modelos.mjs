// 4.5. Solo datos en memoria. No admite transporte, almacén ni acciones de ejecución.
import {
  createAssetModel,
  normalizeAssetModelText,
} from '../../functions/lib/admin-asset-models.js';
import { check, digest, sha } from './core.mjs';

export async function modelDraft(input) {
  let draft;
  // El repositorio inerte captura la salida del validador de la aplicación.
  await createAssetModel({ uid: 'local', authorized: true, role: 'admin' }, input, {
    repository: {
      hasCanonicalPermission: async () => true,
      create: async (_, value) => {
        draft = value;
        return 'local';
      },
    },
  });
  return draft;
}
export function identity(draft) {
  const { fabricanteId, modeloNoNormalizado, nombreNormalizado } = draft;
  const tipo = modeloNoNormalizado ? 'modeloNo' : 'nombre';
  const valorNormalizado = modeloNoNormalizado ?? nombreNormalizado;
  check(!!valorNormalizado, 'Identidad vacía');
  return {
    id: sha(JSON.stringify([fabricanteId, tipo, valorNormalizado])),
    fabricanteId,
    tipo,
    valorNormalizado,
  };
}
function fields(draft) {
  const { notas, ...data } = draft;
  return { ...data, notaHash: notas ? sha(notas) : null };
}
function index(values) {
  const result = new Map();
  for (const v of values) {
    check(
      typeof v.id === 'string' && v.id && !v.id.includes('/') && !result.has(v.id),
      'ID repetido o inválido',
    );
    result.set(v.id, v);
  }
  return result;
}
function requireRef(refs, id) {
  const ref = refs.get(id);
  check(
    ref?.activo === true && !!ref.nombre && !/\bprueba\b/iu.test(ref.nombre),
    'Referencia ausente, inactiva o de prueba',
  );
}
function snapshot(state) {
  const categories = index(state.categorias),
    makers = index(state.fabricantes);
  const models = index(state.modelos_activos),
    keys = index(state.modelos_activos_claves);
  check(models.size === keys.size, 'Reserva huérfana o ausente');
  for (const m of models.values()) {
    check(
      m.nombreNormalizado === normalizeAssetModelText(m.nombre) &&
        m.modeloNoNormalizado === (m.modeloNo ? normalizeAssetModelText(m.modeloNo) : null),
      'Normalización de destino incoherente',
    );
    const key = identity(m);
    check(
      digest(keys.get(key.id) ?? null) === digest({ ...key, modeloId: m.id }),
      'Reserva incoherente',
    );
    check(categories.has(m.categoriaId) && makers.has(m.fabricanteId), 'Referencia huérfana');
  }
  return { categories, makers, models, keys };
}

export async function simulateModels(rows, state, previous = []) {
  const { categories, makers, models, keys } = snapshot(state);
  const prior = new Map(previous.map((v) => [v.source, v]));
  check(prior.size === previous.length, 'Mapa repetido');
  const seen = new Set(),
    groups = new Map(),
    review = [],
    links = [],
    proposals = [];
  for (const { source, input, hold } of rows) {
    check(
      Number.isSafeInteger(source) && source > 0 && !seen.has(source),
      'Origen repetido o inválido',
    );
    seen.add(source);
    const draft = await modelDraft(input);
    requireRef(categories, draft.categoriaId);
    requireRef(makers, draft.fabricanteId);
    const key = identity(draft),
      data = fields(draft);
    const fingerprint = digest(data);
    const id = sha('local/modelos/' + source).slice(0, 32);
    const entry = { source, id, key, draft, fingerprint, hold };
    if (!groups.has(key.id)) groups.set(key.id, []);
    groups.get(key.id).push(entry);
  }
  for (const group of groups.values()) {
    for (const entry of group) {
      const { source, id, key, draft, fingerprint, hold } = entry;
      const old = prior.get(source),
        reservation = keys.get(key.id);
      if (old)
        check(
          old.fingerprint === fingerprint && old.id === reservation?.modeloId,
          'Deriva del mapa previo',
        );
      if (group.length > 1 || hold) {
        review.push({
          source,
          reason: group.length > 1 ? 'colisión' : hold,
          peers: group.map((e) => e.source),
        });
        continue;
      }
      if (reservation) {
        const current = models.get(reservation.modeloId);
        const same =
          current.activo === true &&
          !/\bprueba\b/iu.test(current.nombre) &&
          Object.entries(fields(draft)).every(([k, v]) => (current[k] ?? null) === v);
        if (!same) review.push({ source, reason: 'clave reservada con diferencias' });
        else links.push({ source, id: current.id, fingerprint });
        continue;
      }
      check(!models.has(id), 'ID local ocupado');
      proposals.push({ source, id, key, draft, fingerprint });
    }
  }
  check(
    [...prior.keys()].every((k) => seen.has(k)),
    'Falta origen previamente vinculado',
  );
  check(proposals.length + links.length + review.length === rows.length, 'Balance incompleto');
  index(proposals);
  return { mode: 'simulación local', proposals, links, review, unique: groups.size };
}

export function projectModels(state, proposals) {
  const projected = {
    ...state,
    modelos_activos: [
      ...state.modelos_activos,
      ...proposals.map(({ id, draft }) => ({ id, ...fields(draft), activo: true })),
    ],
    modelos_activos_claves: [
      ...state.modelos_activos_claves,
      ...proposals.map(({ id, key }) => ({ ...key, modeloId: id })),
    ],
  };
  snapshot(projected);
  return projected;
}
