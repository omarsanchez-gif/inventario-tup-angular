import { createHash } from 'node:crypto';
import { validDocumentId } from './inventory-scope.js';

type Destination =
  | { tipo: 'persona'; usuarioId: string | null; externoId: string; nombre: string }
  | {
      tipo: 'area';
      areaDestinoId: string | null;
      externoId: string;
      nombre: string;
      campusDestinoId: string | null;
    };

export interface HistoricalFact {
  instancia: string;
  id: string;
  activoId: string;
  lote: string;
  operador: string | null;
  areaEntrega: string | null;
  fecha?: string | null;
  precision: 'instante' | 'dia' | 'desconocida';
  zona: string | null;
}
export interface HistoricalLink {
  entrega: HistoricalFact;
  destino: Destination;
  estado: 'vigente' | 'devuelta' | 'transferida';
  salida?: HistoricalFact;
  anterior?: string;
}
function check(valid: unknown): asserts valid {
  if (!valid) throw Error('Custodia histórica pendiente de conciliación.');
}
export function checkDate(fact: HistoricalFact) {
  const d = fact.fecha;
  if (fact.precision === 'desconocida') {
    check(d == null);
    return;
  }
  check(typeof d === 'string' && Number.isFinite(Date.parse(d)));
  check(
    /^\d{4}-\d{2}-\d{2}$/u.test(d.slice(0, 10)) &&
      new Date(d.slice(0, 10)).toISOString().slice(0, 10) === d.slice(0, 10),
  );
  check(
    fact.precision === 'dia'
      ? d.length === 10
      : fact.precision === 'instante' && /T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/u.test(d),
  );
}
export function historicalKey(fact: HistoricalFact) {
  check([fact.instancia, fact.id, fact.activoId, fact.lote].every(validDocumentId));
  return createHash('sha256')
    .update(JSON.stringify([fact.instancia, 'movimiento', fact.id]))
    .digest('hex');
}

export function custodyChain(
  asset: string,
  archived: boolean,
  links: readonly HistoricalLink[],
  current: string | null,
) {
  const entries = new Map<string, HistoricalLink>();
  const exits = new Map<string, string>();
  let open: string | null = null;
  for (const link of links) {
    const { entrega, destino, salida, estado } = link;
    checkDate(entrega);
    if (salida) {
      checkDate(salida);
      if (entrega.fecha && salida.fecha && salida.precision === entrega.precision)
        check(Date.parse(entrega.fecha) <= Date.parse(salida.fecha));
    }
    const key = historicalKey(entrega);
    check(
      entrega.activoId === asset &&
        !entries.has(key) &&
        validDocumentId(destino.externoId) &&
        destino.nombre.trim(),
    );
    check(['vigente', 'devuelta', 'transferida'].includes(estado));
    if (estado === 'vigente') {
      check(!archived && !open && !salida && key === current);
      check(
        destino.tipo === 'persona'
          ? validDocumentId(destino.usuarioId)
          : destino.tipo === 'area' &&
              validDocumentId(destino.areaDestinoId) &&
              validDocumentId(destino.campusDestinoId),
      );
      open = key;
    } else {
      check(salida && salida.activoId === asset && salida.instancia === entrega.instancia);
      const exit = historicalKey(salida);
      check(!exits.has(exit) && exit !== key);
      exits.set(exit, key);
    }
    entries.set(key, link);
  }
  check(current === open);
  for (const [id, link] of entries) {
    const source = exits.get(id);
    check(link.anterior === source);
    if (source) {
      const prior = entries.get(source);
      check(prior?.estado === 'transferida' && prior.salida);
      check(
        (prior.salida.fecha ?? null) === (link.entrega.fecha ?? null) &&
          prior.salida.precision === link.entrega.precision,
      );
    }
    if (link.estado === 'transferida') check(entries.has(historicalKey(link.salida!)));
  }
  // Follow the explicit edges, never pair by proximity of dates.
  const visited = new Set<string>();
  for (const [id, entry] of entries) {
    if (entry.anterior) continue;
    let key = id;
    while (entries.has(key)) {
      check(!visited.has(key));
      visited.add(key);
      const next = entries.get(key)!;
      if (next.estado !== 'transferida') break;
      key = historicalKey(next.salida!);
    }
  }
  check(visited.size === entries.size);
  return { current: open, entries };
}
