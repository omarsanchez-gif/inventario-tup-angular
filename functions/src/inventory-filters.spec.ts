import { describe, expect, it } from 'vitest';
import { assignmentCondition, inventoryFilters, modelOptions } from './inventory-filters.js';

describe('MOD-072 filtros del conjunto autorizado', () => {
  it('rechaza IDs inválidos, estados ajenos, condiciones y flags ambiguos', () => {
    const read = (input: Record<string, unknown>) =>
      inventoryFilters(input, () => {
        throw Error('invalid');
      });
    for (const input of [
      { categoriaId: 'a/b' },
      { campusId: ' ' },
      { fabricanteId: ['f'] },
      { estado: 'otro' },
      { condicion: 'otro' },
      { includeFilters: false },
    ])
      expect(() => read(input)).toThrow();
    expect(read({ estado: 'Pendiente', campusId: '01' })).toEqual({
      campusId: '01',
      estado: 'Pendiente',
    });
  });
  it('distingue destino físico, persona, ausencia y legado sin vínculo', () => {
    const p = { custodiaId: 'c', asignado: true };
    expect(assignmentCondition(p)).toBe('persona');
    expect(assignmentCondition({ ...p, areaDestinoId: 'a' })).toBe('ubicacion');
    expect(assignmentCondition({ asignado: false })).toBe('sinAsignacion');
    for (const item of [{}, { asignado: true }, { asignado: null }])
      expect(assignmentCondition(item)).toBe('desconocido');
  });
  it('deduplica opciones por identidad y omite referencias sin etiqueta', () => {
    const m = { categoriaId: 'c', categoria: 'Uno', fabricanteId: 'f', fabricante: 'Marca' };
    expect(modelOptions([m, m, { ...m, fabricanteId: 'x', fabricante: '' }])).toEqual({
      categorias: [{ id: 'c', nombre: 'Uno' }],
      fabricantes: [{ id: 'f', nombre: 'Marca' }],
    });
  });
});
