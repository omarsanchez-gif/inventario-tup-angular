// Proyección de catálogo en memoria. Sin CLI, adaptador de red ni reconciliación de contadores.
import { check, digest, sha } from './core.mjs';
import {
  createArea,
  normalizeAreaName,
  MAX_SUPPORTED_AREAS,
} from '../../functions/lib/admin-areas.js';
import { normalizeCampusName, normalizeCampusCode } from '../../functions/lib/admin-campuses.js';

export const areaKey = (campusId, normal) =>
  sha(['campus', campusId, 'nombre', normal].join('\u001f'));
export const campusKey = (type, normal) => sha([type, normal].join('\u001f'));
export const limit = MAX_SUPPORTED_AREAS;
export function validateState(s) {
  const index = (rows) => {
    const m = new Map(rows.map((x) => [x.id, x]));
    check(
      m.size === rows.length && rows.every((r) => typeof r.id === 'string' && r.id.trim()),
      'Identidades repetidas o vacías',
    );
    return m;
  };
  const campuses = index(s.campus),
    reserved = index(s.campus_claves),
    areas = index(s.areas),
    keys = index(s.areas_claves);
  check(
    reserved.size === campuses.size * 2 && keys.size === areas.size && areas.size <= limit,
    'Capacidad o reservas incompletas',
  );
  for (const c of campuses.values()) {
    check(
      typeof c.activo === 'boolean' &&
        c.codigoNormalizado === normalizeCampusCode(c.codigo) &&
        c.nombreNormalizado === normalizeCampusName(c.nombre),
      'Campus inválido',
    );
    for (const [type, value] of [
      ['nombre', c.nombreNormalizado],
      ['codigo', c.codigoNormalizado],
    ]) {
      const k = reserved.get(campusKey(type, value));
      check(
        k?.campusId === c.id && k.tipo === type && k.valorNormalizado === value,
        'Reserva de Campus inválida',
      );
    }
    check(
      c.cantidadAreas === s.areas.filter((x) => x.campusId === c.id).length,
      'Contador territorial inconsistente',
    );
  }
  for (const a of areas.values()) {
    const normal = normalizeAreaName(a.nombre),
      k = keys.get(areaKey(a.campusId, normal));
    check(
      campuses.has(a.campusId) &&
        typeof a.activo === 'boolean' &&
        normal &&
        a.nombreNormalizado === normal &&
        k?.areaId === a.id &&
        k.campusId === a.campusId &&
        k.nombreNormalizado === normal,
      'Reserva de Área inválida',
    );
  }
  return { campuses, areas, keys };
}

async function draft(campusId, nombre) {
  let data;
  await createArea(
    { uid: 'solo-ensayo', authorized: true },
    { campusId, nombre, notas: null },
    {
      repository: {
        hasCanonicalPermission: async () => true,
        create: async (_, d) => {
          data = d;
          return 'en-memoria';
        },
      },
    },
  );
  return data;
}

export function territory(row) {
  if (row.deleted || row.state === 'deleted') return 'baja histórica';
  if (row.base === 'null' && row.current === 'null') return 'excepción sin ubicación';
  if (row.base === 'null') return 'solo actual';
  if (row.current === 'null') return 'solo predeterminada';
  return row.base === row.current ? 'iguales' : 'distintas';
}

export async function simulate(before, proposals) {
  const after = structuredClone(before);
  const { campuses, areas, keys } = validateState(after);
  const ids = new Set(),
    seen = new Set(),
    rows = [];
  for (const p of proposals) {
    check(p.ref && !ids.has(p.ref), 'Referencia repetida');
    ids.add(p.ref);
    if (p.historical || !p.campusId) {
      rows.push({ ...p, action: p.historical ? 'histórico' : 'revisión' });
      continue;
    }
    const c = campuses.get(p.campusId);
    check(c, 'Campus desconocido');
    const d = await draft(p.campusId, p.name);
    const key = areaKey(c.id, d.nombreNormalizado);
    check(!seen.has(key), 'Duplicado en la misma sede');
    seen.add(key);
    const matched = areas.get(keys.get(key)?.areaId);
    let action, id;
    if (!c.activo) action = 'campus inactivo';
    else if (matched) {
      id = matched.id;
      action = matched.activo ? 'coincidencia' : 'área inactiva';
    } else {
      check(areas.size < limit, 'Capacidad agotada');
      id = 'local-' + digest([c.id, key]).slice(0, 24);
      check(!areas.has(id), 'Colisión en la proyección');
      const area = { ...d, activo: true, id },
        slot = { id: key, campusId: c.id, nombreNormalizado: d.nombreNormalizado, areaId: id };
      after.areas.push(area);
      after.areas_claves.push(slot);
      areas.set(id, area);
      keys.set(key, slot);
      c.cantidadAreas++;
      action = 'alta propuesta';
    }
    rows.push({ ...p, key, normal: d.nombreNormalizado, action, id });
  }
  validateState(after);
  return { after, rows, created: after.areas.length - before.areas.length };
}
