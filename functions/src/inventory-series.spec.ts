import { describe, expect, it } from 'vitest';
import { nextPlate, validateCutover } from './inventory-series.js';

describe('ACT-005 continuidad de placas', () => {
  it('conserva el prefijo, los ceros y la precisión al pasar de un número a otro', () => {
    expect(nextPlate('TUP-0099')).toBe('TUP-0100');
    expect(nextPlate('009')).toBe('010');
    expect(nextPlate('P999')).toBe('P1000');
    expect(nextPlate('T-9007199254740992')).toBe('T-9007199254740993');
    expect(() => nextPlate('TUP')).toThrow();
  });
  it('exige una placa presente en el corte y detecta un número posterior en la serie', () => {
    const cut = { lote: 'ensayo', ultimaPlaca: 'TUP-0099', placas: ['TUP-0099', 'TUP-0011'] };
    expect(validateCutover(cut)).toEqual({ lote: 'ensayo', placaCorte: 'TUP-0099' });
    expect(() => validateCutover({ ...cut, placas: ['TUP-0011'] })).toThrow();
    expect(() => validateCutover({ ...cut, placas: [...cut.placas, 'tup-00100'] })).toThrow();
  });
});
