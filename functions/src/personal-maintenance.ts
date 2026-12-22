import { accreditedDelivery, isOpenCustody } from './custody-evidence.js';
import { Timestamp, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { firestore as db } from './authorization-runtime.js';
import { validDocumentId } from './inventory-scope.js';
import { readLabels } from './inventory-search.js';
import { batchRead } from './responsiva-scope.js';
import { deliveryDay } from './responsiva-confirmation.js';
import { showInterval, validInterval, visitCanBeAnswered } from './maintenance-hours.js';
import { validInvitationId } from './maintenance-invitation.js';
import { validVisitDate } from './maintenance-schedule.js';
import {
  formatVisitDate,
  personalReplyLabels,
  type PersonalVisit,
  type PersonalVisitFilters,
  type PersonalVisitList,
} from './maintenance-overview.js';

export function personalFilters(data: Record<string, unknown>): PersonalVisitFilters {
  const { operation, vista, page, search } = data;
  if (
    Array.isArray(data) ||
    Object.keys(data).length !== 4 ||
    operation !== 'listMine' ||
    (vista !== 'programadas' && vista !== 'realizadas') ||
    typeof page !== 'number' ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    typeof search !== 'string' ||
    search.length > 150
  )
    throw new HttpsError('invalid-argument', 'Revise los filtros de Mis mantenimientos.');
  return { operation, vista, page, search };
}

const custodyRef = (assetId: string, custodyId: string) =>
  db.collection('activos').doc(assetId).collection('custodias').doc(custodyId);

async function deliveries(tx: Transaction, refs: ReturnType<typeof custodyRef>[], person: string) {
  const records = await batchRead(tx, refs, [
    'usuarioId',
    'fechaEntrega',
    'fechaDevolucion',
    'vigencia',
    'procedencia',
    'acreditada',
    'fechaIncorporacion',
  ]);
  return new Map(
    records
      .filter((c) => c.exists && c.get('usuarioId') === person && accreditedDelivery(c))
      .map((c) => [c.ref.path, c]),
  );
}

function invitation(
  visit: DocumentSnapshot,
  asset: DocumentSnapshot,
  person: string,
  verified: boolean,
  fecha: string,
  franja: string | undefined,
  now: Date,
): Pick<PersonalVisit, 'respuesta' | 'invitacionId'> {
  const id = visit.get('invitacionId');
  if (
    !validInvitationId(id) ||
    visit.get('custodiaId') !== asset.get('custodiaId') ||
    visit.get('usuarioCustodioId') !== person
  )
    return { respuesta: 'ninguna' };
  const reply = visit.get('respuestaInvitacion');
  if (reply === 'aceptada' || reply === 'cambiada') return { respuesta: reply };
  if (
    !verified ||
    reply !== null ||
    !Number.isSafeInteger(visit.get('version')) ||
    visit.get('version') < 1
  )
    return { respuesta: 'ninguna' };
  if (!visitCanBeAnswered(fecha, franja, deliveryDay(now), now)) return { respuesta: 'vencida' };
  return { respuesta: 'pendiente', invitacionId: id };
}

// An appointment follows the open delivery. Its previous invitation never follows a transfer.
export async function personalAppointments(
  tx: Transaction,
  assets: DocumentSnapshot[],
  category: string,
  person: string,
  verified: boolean,
): Promise<PersonalVisit[]> {
  const candidates = assets.filter(
    (a) => a.get('asignado') === true && validDocumentId(a.get('custodiaId')),
  );
  const ref = (a: DocumentSnapshot) => custodyRef(a.id, a.get('custodiaId'));
  const own = await deliveries(tx, candidates.map(ref), person);
  const current = candidates.filter((a) => {
    const record = own.get(ref(a).path);
    return record && isOpenCustody(record);
  });
  if (!current.length) return [];
  const [models, areas, visits, kind] = await Promise.all([
    readLabels(
      db,
      tx,
      'modelos_activos',
      current.map((a) => a.get('modeloId')),
      ['categoriaId'],
    ),
    readLabels(
      db,
      tx,
      'areas',
      current.map((a) => a.get('areaId')),
      ['nombre'],
    ),
    readLabels(
      db,
      tx,
      'mantenimientos',
      current.map((a) => a.get('mantenimientoProgramadoId')),
      [
        'activoId',
        'estado',
        'fechaProgramada',
        'franja',
        'version',
        'invitacionId',
        'respuestaInvitacion',
        'usuarioCustodioId',
        'custodiaId',
      ],
    ),
    tx.get(db.collection('categorias').doc(category)),
  ]);
  if (!kind.exists) return [];
  const eligible = new Set(
    models.filter((m) => m.get('categoriaId') === category).map((m) => m.id),
  );
  const available = new Set(areas.map((a) => a.id));
  const byId = new Map(visits.map((v) => [v.id, v]));
  const now = new Date();
  const rows: PersonalVisit[] = [];
  for (const asset of current) {
    const visit = byId.get(asset.get('mantenimientoProgramadoId'));
    const fecha = visit?.get('fechaProgramada'),
      franja = visit?.get('franja');
    if (
      !visit ||
      visit.get('activoId') !== asset.id ||
      visit.get('estado') !== 'programada' ||
      !eligible.has(asset.get('modeloId')) ||
      !available.has(asset.get('areaId')) ||
      !validVisitDate(fecha) ||
      (franja !== undefined && !validInterval(franja))
    )
      continue;
    rows.push({
      fecha,
      ...(franja ? { franja } : {}),
      placa: asset.get('placa') ?? '',
      equipo: asset.get('nombre') ?? '',
      ...invitation(visit, asset, person, verified, fecha, franja, now),
    });
  }
  return rows;
}

// A closure belongs to the original delivery, never to a name or the scheduled recipient.
export async function personalCompletions(
  tx: Transaction,
  person: string,
): Promise<PersonalVisit[]> {
  const snapshot = await tx.get(
    db
      .collection('mantenimientos')
      .where('cierre.usuarioCustodioId', '==', person)
      .select(
        'estado',
        'activoId',
        'fechaCierre',
        'cierre.custodiaId',
        'cierre.fechaRealizada',
        'cierre.placa',
        'cierre.equipo',
        'cierre.observaciones',
      ),
  );
  const visits = snapshot.docs.filter(
    (v) =>
      v.get('estado') === 'realizada' &&
      validDocumentId(v.get('activoId')) &&
      validDocumentId(v.get('cierre.custodiaId')),
  );
  const ref = (v: DocumentSnapshot) => custodyRef(v.get('activoId'), v.get('cierre.custodiaId'));
  const own = await deliveries(tx, visits.map(ref), person);
  const rows: PersonalVisit[] = [];
  for (const visit of visits) {
    const delivery = own.get(ref(visit).path);
    const returned = delivery?.get('fechaDevolucion'),
      closed = visit.get('fechaCierre');
    const c = visit.get('cierre');
    if (
      !delivery ||
      !(closed instanceof Timestamp) ||
      (delivery.get('fechaEntrega') instanceof Timestamp
        ? delivery.get('fechaEntrega').toMillis() > closed.toMillis()
        : c.custodiaAcreditadaAlCerrar !== true ||
          delivery.get('fechaIncorporacion').toMillis() > closed.toMillis()) ||
      (returned != null &&
        (!(returned instanceof Timestamp) || returned.toMillis() < closed.toMillis())) ||
      !validVisitDate(c.fechaRealizada)
    )
      continue;
    rows.push({
      fecha: c.fechaRealizada,
      placa: c.placa,
      equipo: c.equipo,
      observaciones: c.observaciones || 'Sin observaciones',
    });
  }
  return rows;
}

export function personalPage(
  rows: PersonalVisit[],
  input: PersonalVisitFilters,
): PersonalVisitList {
  const normalize = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const query = normalize(input.search);
  const found = rows.filter(
    (r) =>
      !query ||
      [
        r.placa,
        r.equipo || 'Computadora',
        formatVisitDate(r.fecha),
        r.fecha,
        r.franja ?? '',
        showInterval(r.franja) || (r.respuesta ? 'Sin franja definida' : ''),
        r.respuesta ? personalReplyLabels[r.respuesta] : '',
        r.observaciones ?? '',
      ].some((value) => normalize(value).includes(query)),
  );
  const direction = input.vista === 'realizadas' ? -1 : 1;
  found.sort(
    (a, b) =>
      direction * a.fecha.localeCompare(b.fecha) ||
      (a.franja ?? '').localeCompare(b.franja ?? '') ||
      a.placa.localeCompare(b.placa, 'es'),
  );
  const page = Math.min(input.page, Math.max(1, Math.ceil(found.length / 10)));
  return { page, total: found.length, items: found.slice((page - 1) * 10, page * 10) };
}
