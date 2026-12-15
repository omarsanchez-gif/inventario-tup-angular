import { FieldValue, type Transaction, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  dailyHours,
  hoursProblem,
  interval,
  sortedSlots,
  validInterval,
  type WeeklyHours,
  type Occupancy,
  type HoursRequest,
} from './maintenance-hours.js';
import type { ScheduleRequest, ScheduledVisit } from './maintenance-schedule.js';
import { deliveryDay } from './responsiva-confirmation.js';

const config = (db: Firestore) => db.doc('mantenimiento_configuracion/horarios');
const ledger = (db: Firestore, date: string) => db.doc('mantenimiento_cupos/' + date);
function inconsistent(): never {
  throw new HttpsError('failed-precondition', 'Revise el horario y las reservas de mantenimiento.');
}
async function weekly(tx: Transaction, db: Firestore): Promise<WeeklyHours> {
  const snap = await tx.get(config(db));
  if (!snap.exists) return { revision: 0, franjas: [] };
  const revision = snap.get('revision'),
    franjas = snap.get('franjas');
  if (!Number.isSafeInteger(revision) || revision < 1 || hoursProblem(franjas)) inconsistent();
  return { revision, franjas: sortedSlots(franjas) };
}
async function occupancy(tx: Transaction, db: Firestore, date: string): Promise<Occupancy> {
  const doc = await tx.get(ledger(db, date));
  if (!doc.exists) return {};
  const rows: Occupancy = doc.get('ocupados');
  if (!rows || typeof rows !== 'object' || Array.isArray(rows)) inconsistent();
  for (const [key, count] of Object.entries(rows)) {
    if (!validInterval(key) || !Number.isSafeInteger(count) || count < 1) inconsistent();
  }
  return rows;
}
export async function hoursOperation(
  tx: Transaction,
  db: Firestore,
  input: HoursRequest,
  uid: string,
) {
  const current = await weekly(tx, db);
  if (input.operation === 'readHours') return current;
  if (input.operation === 'availability') {
    const occupied = current.revision ? await occupancy(tx, db, input.fecha) : {};
    const now = new Date();
    return dailyHours(current, input.fecha, occupied, deliveryDay(now), now);
  }
  if (current.revision !== input.revision)
    throw new HttpsError('aborted', 'El horario cambió. Recargue antes de editar.');
  const problem = hoursProblem(input.franjas);
  if (problem) throw new HttpsError('invalid-argument', problem);
  const next = { revision: current.revision + 1, franjas: sortedSlots(input.franjas) };
  tx.set(config(db), {
    ...next,
    actualizadoPor: uid,
    fechaActualizacion: FieldValue.serverTimestamp(),
  });
  return next;
}
// A move can reuse the current computer's own place in a newly overlapping slot.
function release(occupied: Occupancy, slot: string) {
  const count = occupied[slot];
  if (!count) inconsistent();
  if (count === 1) delete occupied[slot];
  else occupied[slot] = count - 1;
}
export async function releaseVisit(tx: Transaction, db: Firestore, fecha: string, slot: unknown) {
  if (slot === undefined) return;
  if (!validInterval(slot)) inconsistent();
  const occupied = await occupancy(tx, db, fecha);
  release(occupied, slot);
  const ref = ledger(db, fecha);
  if (Object.keys(occupied).length) tx.set(ref, { ocupados: occupied });
  else tx.delete(ref);
}
export async function invitationSlots(
  tx: Transaction,
  db: Firestore,
  fecha: string,
  prior: ScheduledVisit,
  now: Date,
) {
  const hours = await weekly(tx, db);
  const today = deliveryDay(now);
  if (fecha < today || (!hours.revision && fecha === today))
    throw new HttpsError('invalid-argument', 'Seleccione una fecha futura.');
  const occupied = hours.revision ? await occupancy(tx, db, fecha) : {};
  if (prior.fecha === fecha && prior.franja) release(occupied, prior.franja);
  const rows = dailyHours(hours, fecha, occupied, today, now).franjas;
  return {
    revision: hours.revision,
    franjas: rows
      .filter(
        (row) =>
          !row.pasada &&
          row.disponibles > 0 &&
          !(prior.fecha === fecha && prior.franja === interval(row)),
      )
      .map(interval),
  };
}

export async function reserve(
  tx: Transaction,
  db: Firestore,
  input: Pick<
    Extract<ScheduleRequest, { operation: 'save' }>,
    'fecha' | 'franja' | 'revisionHorario'
  >,
  prior: ScheduledVisit | null,
) {
  const hours = await weekly(tx, db);
  if (!hours.revision) {
    if (input.franja || prior?.franja) inconsistent();
    return;
  }
  if (!input.franja || input.revisionHorario !== hours.revision)
    throw new HttpsError('aborted', 'El horario cambió. Consulte la disponibilidad de nuevo.');
  const slot = input.franja;
  const target = await occupancy(tx, db, input.fecha);
  let source: Occupancy | undefined;
  if (prior?.franja) {
    source = prior.fecha === input.fecha ? target : await occupancy(tx, db, prior.fecha);
    release(source, prior.franja);
  }
  const now = new Date();
  const selected = dailyHours(hours, input.fecha, target, deliveryDay(now), now).franjas.find(
    (row) => interval(row) === slot,
  );
  if (!selected || selected.pasada)
    throw new HttpsError('aborted', 'Franja no disponible. Actualice el horario.');
  if (selected.disponibles < 1)
    throw new HttpsError('resource-exhausted', 'La franja ya no tiene cupos.');
  target[slot] = (target[slot] ?? 0) + 1;
  if (source && source !== target && prior) {
    const ref = ledger(db, prior.fecha);
    if (Object.keys(source).length) tx.set(ref, { ocupados: source });
    else tx.delete(ref);
  }
  tx.set(ledger(db, input.fecha), { ocupados: target });
}
