import { validDocumentId } from './inventory-scope.js';
import { statusTypes } from './inventory-statuses.js';

const conditions = ['persona', 'ubicacion', 'sinAsignacion', 'desconocido'];
export const filterKeys = [
  'campusId',
  'categoriaId',
  'fabricanteId',
  'estado',
  'condicion',
  'includeFilters',
] as const;
export type InventoryFilters = Partial<
  Record<Exclude<(typeof filterKeys)[number], 'includeFilters'>, string> & { includeFilters: true }
>;
export type InventoryOptions = Record<
  'categorias' | 'fabricantes',
  { id: string; nombre: string }[]
>;

export function inventoryFilters(input: Record<string, unknown>, invalid: () => never) {
  const result: InventoryFilters = {};
  for (const key of filterKeys) {
    const value = input[key];
    if (value === undefined) continue;
    if (key === 'includeFilters') {
      if (value !== true) invalid();
      result.includeFilters = true;
    } else {
      if (
        !validDocumentId(value) ||
        (key === 'estado' && !statusTypes.has(value)) ||
        (key === 'condicion' && !conditions.includes(value))
      )
        invalid();
      result[key] = value;
    }
  }
  return result;
}

export function assignmentCondition(item: Record<string, unknown>) {
  const linked = validDocumentId(item['custodiaId']);
  if (linked && item['asignado'] === true) {
    return validDocumentId(item['areaDestinoId']) ? 'ubicacion' : 'persona';
  }
  return !linked && item['asignado'] === false ? 'sinAsignacion' : 'desconocido';
}

type Key = 'categoriaId' | 'fabricanteId';
type Model = { categoriaId: string; fabricanteId: string; categoria: string; fabricante: string };
export function modelOptions(models: Model[]): InventoryOptions {
  const choices = (key: Key, label: 'categoria' | 'fabricante') => {
    const result = new Map<string, string>();
    for (const m of models) if (m[key] && m[label]) result.set(m[key], m[label]);
    return Array.from(result, ([id, nombre]) => ({ id, nombre })).sort(
      (a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.id.localeCompare(b.id),
    );
  };
  return {
    categorias: choices('categoriaId', 'categoria'),
    fabricantes: choices('fabricanteId', 'fabricante'),
  };
}
