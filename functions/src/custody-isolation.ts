import { createHash } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import {
  custodyChain,
  historicalKey,
  type HistoricalFact,
  type HistoricalLink,
} from './custody-history.js';

export interface HistoricalEvidence {
  asset: string;
  archived: boolean;
  current: string | null;
  links: readonly HistoricalLink[];
  incorporated: Timestamp;
}
interface Contract {
  readonly asset: string;
  readonly revision: number;
  readonly nativeCustody: boolean;
  readonly fingerprint: string | null;
  readonly eligibleUserIds: readonly string[];
  readonly destinations: ReadonlyMap<string, string>;
  readonly reservedFacts: ReadonlyMap<string, string>;
}
function requireMatch(ok: unknown): asserts ok {
  if (!ok) throw Error('Revisión institucional del vínculo histórico requerida.');
}
function instant(fact: HistoricalFact) {
  if (fact.fecha == null) return null;
  return fact.precision === 'dia' ? fact.fecha : Timestamp.fromDate(new Date(fact.fecha));
}
function factData(f: HistoricalFact) {
  return [
    f.instancia,
    f.id,
    f.activoId,
    f.operador,
    f.areaEntrega,
    f.fecha ?? null,
    f.precision,
    f.zona,
  ];
}
function canonical(link: HistoricalLink) {
  const d = link.destino;
  return [
    factData(link.entrega),
    d.tipo,
    d.externoId,
    d.nombre,
    d.tipo === 'persona' ? d.usuarioId : [d.areaDestinoId, d.campusDestinoId],
    link.estado,
    link.salida ? factData(link.salida) : null,
    link.anterior ?? null,
  ];
}

// Pure proposal for an already reconciled asset. No database, event or delivery ports.
export function historicalProposal(e: HistoricalEvidence, state: Contract) {
  requireMatch(
    e.incorporated instanceof Timestamp &&
      e.links.every((l) =>
        [l.entrega, l.salida].every(
          (f) =>
            f?.precision !== 'instante' ||
            (!!f.fecha && Date.parse(f.fecha) <= e.incorporated.toMillis()),
        ),
      ),
  );
  requireMatch(
    e.asset === state.asset && Number.isSafeInteger(state.revision) && state.revision >= 0,
  );
  const { entries, current } = custodyChain(e.asset, e.archived, e.links, e.current);
  const ordered = [...entries].sort(([a], [b]) => a.localeCompare(b));
  const fingerprint = createHash('sha256')
    .update(
      JSON.stringify([e.asset, e.archived, current, ordered.map(([, link]) => canonical(link))]),
    )
    .digest('hex');
  if (state.fingerprint === fingerprint) return { kind: 'unchanged' as const };
  requireMatch(!state.nativeCustody && state.fingerprint === null);
  const ids = new Set<string>();
  const rows = ordered.map(([id, link]) => {
    const { entrega, salida, destino, estado } = link;
    ids.add(id);
    if (salida) ids.add(historicalKey(salida));
    const user = destino.tipo === 'persona' ? destino.usuarioId : null;
    const place = destino.tipo === 'area' ? destino.areaDestinoId : null;
    if (id === current) {
      if (destino.tipo === 'persona') requireMatch(user && state.eligibleUserIds.includes(user));
      else requireMatch(place && state.destinations.get(place) === destino.campusDestinoId);
    }
    return {
      id,
      procedencia: 'historica' as const,
      acreditada: true,
      evidencia: structuredClone(link),
      fechaIncorporacion: e.incorporated,
      nombre: destino.nombre,
      tipoDestino: destino.tipo,
      usuarioId: user,
      areaDestinoId: place,
      campusDestinoId: destino.tipo === 'area' ? destino.campusDestinoId : null,
      vigencia: estado,
      anterior: link.anterior ?? null,
      siguiente: estado === 'transferida' ? historicalKey(salida!) : null,
      fechaEntrega: instant(entrega),
      areaEntrega: entrega.areaEntrega,
      operadorEntrega: entrega.operador,
      ...(salida
        ? {
            procedenciaSalida: 'historica',
            fechaDevolucion: instant(salida),
            operadorDevolucion: salida.operador,
          }
        : {}),
      responsivaId: null,
    };
  });
  for (const id of ids) requireMatch(!state.reservedFacts.has(id));
  const selected = rows.find((row) => row.id === current);
  return {
    kind: 'evidence' as const,
    asset: e.asset,
    fingerprint,
    expectedRevision: state.revision,
    references: [...ids],
    rows,
    protectUsers: [...new Set(rows.flatMap((r) => (r.usuarioId ? [r.usuarioId] : [])))],
    pointer: {
      custodiaId: current,
      asignado: !!current,
      areaDestinoId: selected?.areaDestinoId ?? null,
      responsableNombre: selected?.nombre ?? null,
    },
  };
}
