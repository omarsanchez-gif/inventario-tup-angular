import { describe, expect, it } from 'vitest';
import {
  custodyChain,
  historicalKey,
  type HistoricalFact,
  type HistoricalLink,
} from './custody-history.js';
const fact = (id: string): HistoricalFact => ({
  instancia: 'demo',
  activoId: 'bien',
  lote: 'uno',
  id,
  fecha: '2021-01-01T10:00:00Z',
  zona: 'UTC',
  precision: 'instante',
  operador: null,
  areaEntrega: null,
});
const person: HistoricalLink = {
  entrega: fact('a'),
  estado: 'vigente',
  destino: { tipo: 'persona', usuarioId: 'u', externoId: '1', nombre: 'Prueba' },
};
const id = historicalKey(person.entrega);
const closed: HistoricalLink = { ...person, estado: 'devuelta', salida: fact('b') };
describe('CA-02 CA-14 historical links', () => {
  it('retains distinct facts on one date, archived returns and former staff without an account', () => {
    const former = {
      ...closed,
      destino: { tipo: 'persona' as const, usuarioId: null, externoId: '2', nombre: 'Anterior' },
    };
    expect(custodyChain('bien', true, [former], null).entries.get(id)).toEqual(former);
    expect(custodyChain('bien', false, [], null).current).toBeNull();
    expect(historicalKey({ ...fact('a'), lote: 'otro' })).toBe(id);
  });
  it('pairs a transfer by its external identity even out of order', () => {
    const next: HistoricalLink = {
      ...person,
      anterior: id,
      entrega: fact('b'),
      destino: {
        tipo: 'area',
        areaDestinoId: 'lugar',
        externoId: '3',
        campusDestinoId: 'campus',
        nombre: 'Lugar',
      },
    };
    const prior: HistoricalLink = { ...closed, estado: 'transferida' };
    expect(
      custodyChain('bien', false, [next, prior], historicalKey(next.entrega)).entries.size,
    ).toBe(2);
    expect(() => custodyChain('bien', false, [prior], null)).toThrow();
  });
  it('blocks conflicting custody, duplicate facts, missing exit, mismatched and archived pointers', () => {
    for (const links of [
      [person, person],
      [person, { ...person, entrega: fact('b') }],
      [closed, closed],
      [{ ...closed, salida: undefined }],
      [closed],
    ])
      expect(() => custodyChain('bien', false, links, id)).toThrow();
    expect(() => custodyChain('bien', true, [person], id)).toThrow();
    expect(() => custodyChain('otro', false, [person], id)).toThrow();
  });
});
