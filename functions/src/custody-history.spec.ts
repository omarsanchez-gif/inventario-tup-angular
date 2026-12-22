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
  it.each([null, undefined])(
    'distinguishes unknown delivery and return %s from open state',
    (fecha) => {
      const entrega = { ...fact('a'), precision: 'desconocida' as const, fecha };
      const salida = { ...fact('b'), precision: 'desconocida' as const, fecha };
      expect(custodyChain('bien', false, [{ ...person, entrega }], id).current).toBe(id);
      expect(
        custodyChain('bien', false, [{ ...closed, entrega, salida }], null).current,
      ).toBeNull();
      expect(() =>
        custodyChain('bien', false, [{ ...person, entrega: { ...fact('a'), fecha } }], id),
      ).toThrow();
    },
  );
  it('rejects an invalid date or a return before delivery', () => {
    for (const fecha of ['2020-02-30T12:00:00Z', '2020-01-01T00:00:00Z'])
      expect(() =>
        custodyChain('bien', false, [{ ...closed, salida: { ...fact('b'), fecha } }], null),
      ).toThrow();
  });
  it('rejects contradictory evidence about the same linked transfer', () => {
    const previous: HistoricalLink = { ...closed, estado: 'transferida' };
    const next = {
      ...person,
      anterior: id,
      entrega: { ...fact('b'), fecha: '2024-12-01T11:11:11Z' },
    };
    expect(() =>
      custodyChain('bien', false, [previous, next], historicalKey(next.entrega)),
    ).toThrow();
  });
});
