// Etapa 4.3. Proyección local sin CLI de carga, clientes Firebase ni operaciones de red.
import {
  createManufacturer,
  MAX_SUPPORTED_MANUFACTURERS as limit,
  normalizeManufacturerName as normalize,
} from '../../functions/lib/admin-manufacturers.js';
import { check, digest, sha } from './core.mjs';

export async function draft(nombre, notas) {
  // Usar el contrato de Functions. La única implementación de create captura el borrador en memoria.
  let data;
  await createManufacturer(
    { uid: 'demo-ensayo', role: 'admin', authorized: true },
    { nombre, notas },
    {
      repository: {
        hasCanonicalPermission: async () => true,
        create: async (_, value) => {
          data = value;
          return 'solo-memoria';
        },
      },
    },
  );
  check(/[^\p{C}\p{Z}\p{M}]/u.test(data.nombreNormalizado), 'Sin caracteres visibles');
  return { ...data, activo: true };
}

function group(stats) {
  if (stats.unknown || stats.throughDeleted || stats.oldStatus) return 'revisar referencias';
  if (stats.active) return 'con vigentes';
  if (stats.archived) return 'solo archivo';
  if (stats.models) return 'solo modelos';
  if (stats.deletedModels || stats.deletedAssets) return 'solo bajas';
  return 'sin uso';
}

const volumes = [
  'models',
  'deletedModels',
  'active',
  'archived',
  'deletedAssets',
  'unknown',
  'throughDeleted',
  'oldStatus',
];
function reconcile(source) {
  const rows = source.manufacturers;
  check(rows.length === source.tables.manufacturers, 'Lectura parcial');
  const counts = [
    ...rows.map((r) => r.stats),
    source.nullManufacturer,
    source.zeroManufacturer,
    source.dangling,
    source.missingModel,
  ];
  const totals = {};
  for (const k of volumes) {
    check(
      counts.every((c) => Number.isSafeInteger(c[k]) && c[k] >= 0),
      'Contador inválido',
    );
    totals[k] = counts.reduce((sum, c) => sum + c[k], 0);
  }
  check(
    totals.models + totals.deletedModels === source.tables.models &&
      totals.active + totals.archived + totals.unknown + totals.deletedAssets ===
        source.tables.assets,
    'Referencias incompletas',
  );
  return totals;
}

// La clasificación comercial se aporta en el expediente privado, por identidad y nombre exacto.
export async function project(source, { instance, pin, rulings }) {
  check(
    instance?.trim() && /^[0-9a-f]{64}$/.test(pin) && source.before === pin && source.after === pin,
    'Corte inválido',
  );
  const totals = reconcile(source);
  const records = [],
    ids = new Set(),
    keys = new Map();
  const decisions = new Map(rulings.map((r) => [r.id, r]));
  check(decisions.size === rulings.length, 'Dictamen duplicado');
  for (const row of source.manufacturers) {
    const { id, name, notes, stats, deleted, activeFlag } = row;
    check(Number.isSafeInteger(id) && id > 0 && !ids.has(id), 'Identidad inválida o repetida');
    check(
      typeof deleted === 'boolean' && [null, '0', '1', 'NULL'].includes(activeFlag),
      'Estado de origen inválido',
    );
    ids.add(id);
    const key = [instance, 'manufacturers', id],
      rule = decisions.get(id);
    check(
      rule?.name === name &&
        rule.reason &&
        ['marca', 'comercio', 'variante', 'marcador', 'concepto', 'revisar'].includes(rule.kind),
      'Dictamen ausente o distinto',
    );
    let data = null,
      issue = null;
    try {
      data = await draft(name, notes);
    } catch (e) {
      if (!e.functionalCode && e.message !== 'Sin caracteres visibles') throw e;
      issue = e.functionalCode ?? e.message;
    }
    const normal = typeof name === 'string' ? normalize(name) : '';
    if (normal) {
      if (!keys.has(normal)) keys.set(normal, []);
      keys.get(normal).push(id);
    }
    const status = deleted
      ? 'baja'
      : activeFlag === '0'
        ? 'inactivo'
        : activeFlag === 'NULL'
          ? 'desconocido'
          : 'vigente';
    records.push({
      key,
      id,
      name,
      notes,
      stats,
      status,
      usage: group(stats),
      normal,
      hash: digest([key, row]),
      data,
      issue,
      kind: rule.kind,
      reason: rule.reason,
    });
  }
  check(records.length === decisions.size, 'Dictámenes ajenos al corte');
  const proposals = [];
  for (const r of records) {
    r.duplicates = (keys.get(r.normal) ?? []).filter((id) => id !== r.id);
    r.outcome =
      r.status !== 'vigente'
        ? 'conservar estado'
        : r.issue
          ? 'corregir dato'
          : r.duplicates.length
            ? 'resolver duplicado'
            : !['con vigentes', 'solo archivo'].includes(r.usage)
              ? 'retener para revisión'
              : r.kind !== 'marca'
                ? 'resolver clasificación'
                : 'candidata';
    if (r.outcome === 'candidata')
      proposals.push({ ref: r.key, data: r.data, reservation: sha(r.normal) });
  }
  // La ausencia SQL es distinta de un identificador roto, una etiqueta o un texto como "NULL".
  const missing = source.nullManufacturer;
  if (
    missing.models > 0 &&
    ['con vigentes', 'solo archivo', 'solo modelos'].includes(group(missing))
  ) {
    const data = await draft('No especificado', null);
    check(!keys.has(data.nombreNormalizado), 'Revisar colisión del fabricante autorizado');
    proposals.push({
      ref: [instance, 'referencia sin fabricante', null],
      data,
      reservation: sha(data.nombreNormalizado),
    });
  }
  return {
    records,
    totals,
    proposals,
    conflicts: [...keys.values()].filter((ids) => ids.length > 1),
  };
}

// Solo datos de prueba. El resultado no acredita coincidencias ni capacidad del proyecto remoto.
export function simulate(proposals, fixture) {
  check(
    fixture?.kind === 'sintético' && fixture.complete === true && !fixture.nextPageToken,
    'Exigir escenario sintético completo',
  );
  const { items, keys } = structuredClone(fixture);
  check(items.length <= limit && items.length === keys.length, 'Capacidad o saldo incoherente');
  const byName = new Map(),
    ids = new Set(),
    slots = new Map(keys.map((k) => [k.id, k]));
  for (const item of items) {
    const normal = normalize(item.nombre),
      slot = slots.get(sha(normal));
    check(
      item.id &&
        typeof item.activo === 'boolean' &&
        !ids.has(item.id) &&
        normal &&
        item.nombreNormalizado === normal &&
        !byName.has(normal) &&
        slot?.fabricanteId === item.id &&
        slot.nombreNormalizado === normal,
      'Reserva inválida o duplicado',
    );
    byName.set(normal, item);
    ids.add(item.id);
  }
  const results = [],
    seen = new Set();
  for (const p of proposals) {
    const normal = p.data.nombreNormalizado;
    check(
      p.data.activo === true &&
        normal &&
        normalize(p.data.nombre) === normal &&
        p.reservation === sha(normal) &&
        !seen.has(normal),
      'Propuesta inconsistente',
    );
    seen.add(normal);
    const existing = byName.get(normal);
    if (existing) {
      const state = !existing.activo
        ? 'inactivo'
        : existing.nombre !== p.data.nombre || existing.notas !== p.data.notas
          ? 'revisar'
          : 'coincidencia';
      results.push({ ref: p.ref, state, id: existing.id });
      continue;
    }
    check(items.length < limit, 'Capacidad excedida');
    const id = 'demo-' + p.reservation;
    check(!ids.has(id), 'ID en uso');
    const item = { id, ...p.data };
    byName.set(normal, item);
    ids.add(id);
    items.push(item);
    keys.push({ id: p.reservation, fabricanteId: id, nombreNormalizado: normal });
    results.push({ ref: p.ref, state: 'alta simulada', id });
  }
  return {
    fixture: { kind: 'sintético', complete: true, items, keys },
    results,
    created: items.length - fixture.items.length,
    total: items.length,
    remaining: limit - items.length,
  };
}
