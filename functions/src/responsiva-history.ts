import type { DocumentSnapshot, Transaction } from 'firebase-admin/firestore';
import type { HistoryEvent } from './responsiva-confirmation.js';
const iso = (v: { toDate(): Date } | undefined) => v?.toDate().toISOString() ?? '';
export async function history(
  tx: Transaction,
  record: DocumentSnapshot,
  custody: DocumentSnapshot,
) {
  const [editions, events] = await Promise.all([
    tx.get(
      record.ref
        .collection('emisiones')
        .select('sustituyeId', 'folio', 'fase', 'fechaEmision', 'fechaReserva', 'operadorNombre'),
    ),
    tx.get(record.ref.collection('eventos')),
  ]);
  const rows: HistoryEvent[] = [
    {
      accion: 'Entrega',
      fecha: iso(custody.get('fechaEntrega')),
      operador: custody.get('operadorEntrega') ?? '',
    },
  ];
  for (const e of editions.docs) {
    const parent = editions.docs.find((prev) => prev.id === e.get('sustituyeId'));
    rows.push({
      accion: e.get('fase') === 'emitida' ? 'Emisión' : 'Reserva sin emitir',
      fecha: iso(e.get('fechaEmision') ?? e.get('fechaReserva')),
      folio: e.get('folio'),
      operador: e.get('operadorNombre') ?? '',
      detalle: parent ? 'Sustituye a ' + parent.get('folio') : '',
    });
  }
  for (const e of events.docs) {
    if (!['confirmarEntrega', 'anular'].includes(e.get('accion'))) continue;
    const annulled = e.get('accion') === 'anular';
    rows.push({
      accion: annulled ? 'Anulación' : 'Firma y entrega confirmadas',
      fecha: iso(e.get('fechaRegistro')),
      folio: e.get('folio'),
      operador: e.get('operadorNombre') ?? '',
      detalle: annulled
        ? e.get('motivo')
        : [e.get('fechaEfectiva'), e.get('observaciones')].filter(Boolean).join(' · '),
      ...(annulled ? { originalAnulado: e.get('emisionId') } : {}),
    });
  }
  if (custody.get('fechaDevolucion'))
    rows.push({
      accion: 'Devolución',
      fecha: iso(custody.get('fechaDevolucion')),
      operador: custody.get('operadorDevolucion') ?? '',
    });
  return rows.sort((a, b) => a.fecha.localeCompare(b.fecha));
}
