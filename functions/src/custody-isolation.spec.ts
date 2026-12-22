import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it, vi } from 'vitest';
import { historicalProposal, type HistoricalEvidence } from './custody-isolation.js';
import { historicalKey, type HistoricalFact, type HistoricalLink } from './custody-history.js';

const effects = vi.hoisted(() => ({
  send: vi.fn(),
  deliver: vi.fn(),
  reserve: vi.fn(),
  issue: vi.fn(),
  schedule: vi.fn(),
}));
vi.mock('./institutional-mail.js', () => ({ deliverInstitutionalMail: effects.send }));
vi.mock('./inventory-custody.callable.js', () => ({ manageInventoryCustody: effects.deliver }));
vi.mock('./maintenance-capacity.js', () => ({ reserve: effects.reserve }));
vi.mock('./responsiva-pdf.callable.js', () => ({ manageResponsivaPdf: effects.issue }));
vi.mock('./maintenance-schedule.callable.js', () => ({
  manageMaintenanceSchedule: effects.schedule,
}));
const fact: HistoricalFact = {
  instancia: 'demo',
  id: 'uno',
  activoId: 'bien',
  lote: 'A',
  operador: null,
  areaEntrega: null,
  precision: 'desconocida',
  zona: null,
};
const link: HistoricalLink = {
  entrega: fact,
  destino: { tipo: 'persona', usuarioId: 'p', externoId: 'u', nombre: 'Demo' },
  estado: 'vigente',
};
const current = historicalKey(fact);
const evidence: HistoricalEvidence = {
  asset: 'bien',
  archived: false,
  current,
  links: [link],
  incorporated: Timestamp.fromMillis(1700000000000),
};
const state = {
  asset: 'bien',
  revision: 14,
  nativeCustody: false,
  fingerprint: null,
  eligibleUserIds: ['p'],
  destinations: new Map([['sala', 'sede']]),
  reservedFacts: new Map<string, string>(),
};
describe('CA-07 CA-10 isolated historical evidence', () => {
  it('preserves evidence without creating an operational command or a new delivery on retry', () => {
    const first = historicalProposal(evidence, state);
    if (first.kind !== 'evidence') throw Error();
    expect(first.rows[0]).toMatchObject({
      procedencia: 'historica',
      vigencia: 'vigente',
      areaEntrega: null,
      fechaEntrega: null,
      fechaIncorporacion: evidence.incorporated,
      responsivaId: null,
    });
    expect(Object.keys(first).sort()).toEqual([
      'asset',
      'expectedRevision',
      'fingerprint',
      'kind',
      'pointer',
      'protectUsers',
      'references',
      'rows',
    ]);
    expect(first.pointer).toMatchObject({ custodiaId: current, areaDestinoId: null });
    expect(first.protectUsers).toEqual(['p']);
    const retry = {
      ...evidence,
      incorporated: Timestamp.fromMillis(1700000002000),
      links: [{ ...link, entrega: { ...fact, lote: 'B', fecha: null } }],
    };
    expect(
      historicalProposal(retry, { ...state, fingerprint: first.fingerprint, nativeCustody: true }),
    ).toEqual({ kind: 'unchanged' });
    expect(() => historicalProposal(retry, { ...state, fingerprint: 'otro' })).toThrow();
  });
  it('requires eligible targets and prevents overwriting local custody or colliding with another asset', () => {
    for (const changes of [
      { nativeCustody: true },
      { eligibleUserIds: [] },
      { reservedFacts: new Map([[current, 'otro']]) },
    ])
      expect(() => historicalProposal(evidence, { ...state, ...changes })).toThrow();
    const area: HistoricalLink = {
      ...link,
      destino: {
        tipo: 'area',
        areaDestinoId: 'sala',
        campusDestinoId: 'sede',
        nombre: 'Sala',
        externoId: 'a',
      },
    };
    expect(historicalProposal({ ...evidence, links: [area] }, state)).toMatchObject({
      pointer: { areaDestinoId: 'sala' },
      protectUsers: [],
    });
    expect(() =>
      historicalProposal({ ...evidence, links: [area] }, { ...state, destinations: new Map() }),
    ).toThrow();
  });
  it('keeps closed history and no synthetic open balance on an archived asset', () => {
    const old: HistoricalLink = {
      ...link,
      destino: { tipo: 'persona', nombre: 'Anterior', usuarioId: null, externoId: 'anterior' },
      estado: 'devuelta',
      salida: { ...fact, id: 'dos', precision: 'dia', fecha: '2020-04-09' },
    };
    expect(
      historicalProposal({ ...evidence, archived: true, current: null, links: [old] }, state),
    ).toMatchObject({
      rows: [{ fechaDevolucion: '2020-04-09', vigencia: 'devuelta' }],
      protectUsers: [],
      pointer: { asignado: false, custodiaId: null },
    });
  });
  it('stages evidence atomically before and after an uncertain commit, without deferred effects', () => {
    let saved = { ...state, fingerprint: null as string | null };
    const ledger: string[] = [];
    const attempt = (failure: 'before' | 'after' | 'concurrent' | 'none') => {
      const plan = historicalProposal(evidence, saved);
      if (plan.kind === 'unchanged') return;
      if (failure === 'before') throw Error('before');
      if (failure === 'concurrent') saved.revision++;
      if (saved.revision !== plan.expectedRevision) throw Error('conflict');
      ledger.push(...plan.references);
      saved = { ...saved, revision: saved.revision + 1, fingerprint: plan.fingerprint };
      if (failure === 'after') throw Error('after');
    };
    expect(() => attempt('before')).toThrow('before');
    expect(() => attempt('concurrent')).toThrow('conflict');
    expect(ledger).toEqual([]);
    expect(() => attempt('after')).toThrow('after');
    attempt('none');
    expect(ledger).toEqual([current]);
    expect(saved.revision).toBe(16);
    for (const service of Object.values(effects)) expect(service).not.toHaveBeenCalled();
  });
});
