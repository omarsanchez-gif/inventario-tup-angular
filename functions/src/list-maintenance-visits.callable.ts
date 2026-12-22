import { type Query, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db, institutionalDomain } from './authorization-runtime.js';
import { assetHistory, historyFilters } from './asset-maintenance-history.js';
import { address } from './maintenance-notification.js';
import {
  personalAppointments,
  personalCompletions,
  personalFilters,
  personalPage,
} from './personal-maintenance.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, inventoryViewTypes, validDocumentId } from './inventory-scope.js';
import { currentHolderNames, readLabels } from './inventory-search.js';
import { findingSummary } from './maintenance-closure.js';
import { validVisitDate } from './maintenance-schedule.js';
import {
  replyLabels,
  formatVisitDate,
  type VisitFilters,
  type VisitList,
  type VisitRow,
} from './maintenance-overview.js';

function filters(data: unknown): VisitFilters {
  const invalid = () => new HttpsError('invalid-argument', 'Revise los filtros de mantenimiento.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid();
  const {
    page = 1,
    search = '',
    areaId = '',
    vista = 'programadas',
  } = data as Record<string, unknown>;
  if (
    Object.keys(data).some((k) => !['page', 'search', 'areaId', 'vista'].includes(k)) ||
    (vista !== 'regularizar' &&
      vista !== 'programadas' &&
      vista !== 'realizadas' &&
      vista !== 'pendientes') ||
    typeof page !== 'number' ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    typeof search !== 'string' ||
    search.length > 150 ||
    (areaId !== '' && !validDocumentId(areaId))
  )
    throw invalid();
  return { page, search, areaId, vista };
}

async function scheduledAssets(tx: Transaction, areas: string[] | null) {
  const base = db.collection('activos').where('mantenimientoProgramadoId', '>', '');
  const queries: Query[] = [];
  if (areas === null) queries.push(base);
  else
    for (let i = 0; i < areas.length; i += 30)
      queries.push(base.where('areaId', 'in', areas.slice(i, i + 30)));
  const snapshots = await Promise.all(
    queries.map((q) =>
      tx.get(
        q.select(
          'areaId',
          'mantenimientoProgramadoId',
          'tipoEstado',
          'modeloId',
          'placa',
          'nombre',
          'custodiaId',
          'asignado',
          'responsableNombre',
        ),
      ),
    ),
  );
  return snapshots
    .flatMap((s) => s.docs)
    .filter(
      (a) =>
        validDocumentId(a.get('mantenimientoProgramadoId')) && validDocumentId(a.get('areaId')),
    );
}

async function rows(
  tx: Transaction,
  areas: string[] | null,
  category: string,
): Promise<VisitRow[]> {
  const assets = await scheduledAssets(tx, areas);
  if (!assets.length) return [];
  const [models, areaDocs, visits, categoryDoc] = await Promise.all([
    readLabels(
      db,
      tx,
      'modelos_activos',
      assets.map((a) => a.get('modeloId')),
      ['categoriaId'],
    ),
    readLabels(
      db,
      tx,
      'areas',
      assets.map((a) => a.get('areaId')),
      ['nombre'],
    ),
    readLabels(
      db,
      tx,
      'mantenimientos',
      assets.map((a) => a.get('mantenimientoProgramadoId')),
      [
        'activoId',
        'version',
        'versionActividades',
        'estado',
        'fechaProgramada',
        'franja',
        'invitacionId',
        'respuestaInvitacion',
        'custodiaId',
      ],
    ),
    tx.get(db.collection('categorias').doc(category)),
  ]);

  const computers = new Set(
    models.filter((m) => m.get('categoriaId') === category).map((m) => m.id),
  );
  const areaNames = new Map<string, string>();
  for (const area of areaDocs) {
    const name = area.get('nombre');
    if (typeof name === 'string' && name.trim()) areaNames.set(area.id, name);
  }
  const byVisit = new Map(visits.map((v) => [v.id, v]));
  const eligible = assets.filter((a) => areaNames.has(a.get('areaId')));
  const holders = await currentHolderNames(tx, eligible);
  return eligible.flatMap((asset) => {
    const visit = byVisit.get(asset.get('mantenimientoProgramadoId'));
    const fecha = visit?.get('fechaProgramada');
    if (
      !visit ||
      visit.get('activoId') !== asset.id ||
      visit.get('estado') !== 'programada' ||
      !validVisitDate(fecha)
    )
      return [];
    const areaId = asset.get('areaId');
    return [
      {
        id: visit.id,
        version: visit.get('version'),
        versionActividades: visit.get('versionActividades') ?? 0,
        ...(!categoryDoc.exists ||
        !computers.has(asset.get('modeloId')) ||
        !inventoryViewTypes('activo').includes(asset.get('tipoEstado'))
          ? { soloCancelacion: true }
          : {}),
        respuesta:
          visit.get('invitacionId') &&
          asset.get('asignado') === true &&
          visit.get('custodiaId') === asset.get('custodiaId')
            ? visit.get('respuestaInvitacion') === 'aceptada'
              ? 'aceptada'
              : visit.get('respuestaInvitacion') === 'cambiada'
                ? 'cambiada'
                : 'pendiente'
            : 'ninguna',
        ...(visit.get('franja') ? { franja: visit.get('franja') } : {}),
        fecha,
        placa: asset.get('placa') ?? '',
        equipo: asset.get('nombre') ?? '',
        areaId,
        area: areaNames.get(areaId)!,
        custodio: holders.get(asset.id) ?? null,
      },
    ];
  });
}
async function completedRows(
  tx: Transaction,
  areas: string[] | null,
  pending: boolean,
): Promise<VisitRow[]> {
  const visits = db.collection('mantenimientos');
  const queries: Query[] = [];
  if (areas === null) queries.push(visits.where('cierre.areaId', '>', ''));
  else
    for (let i = 0; i < areas.length; i += 30)
      queries.push(visits.where('cierre.areaId', 'in', areas.slice(i, i + 30)));
  const snapshots = await Promise.all(
    queries.map((q) =>
      tx.get(
        q.select(
          'estado',
          'fechaProgramada',
          'franja',
          'version',
          'cierre.areaId',
          'cierre.area',
          'cierre.placa',
          'cierre.equipo',
          'cierre.custodio',
          'cierre.fechaRealizada',
          'cierre.pendientes',
          'cierre.total',
        ),
      ),
    ),
  );
  return snapshots
    .flatMap((s) => s.docs)
    .flatMap((visit) => {
      const c = visit.get('cierre');
      if (
        visit.get('estado') !== 'realizada' ||
        !validDocumentId(c?.areaId) ||
        !validVisitDate(c.fechaRealizada) ||
        (pending && !c.pendientes)
      )
        return [];
      return [
        {
          id: visit.id,
          version: visit.get('version'),
          fecha: visit.get('fechaProgramada'),
          ...(visit.get('franja') ? { franja: visit.get('franja') } : {}),
          placa: c.placa,
          equipo: c.equipo,
          areaId: c.areaId,
          area: c.area,
          custodio: c.custodio,
          cierre: { fechaRealizada: c.fechaRealizada, pendientes: c.pendientes, total: c.total },
        },
      ];
    });
}
function normalized(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
function list(items: VisitRow[], input: VisitFilters, sinAreas: boolean): VisitList {
  const areas = Array.from(new Map(items.map((r) => [r.areaId, r.area])), ([id, nombre]) => ({
    id,
    nombre,
  })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.id.localeCompare(b.id));
  const query = normalized(input.search);
  const found = items.filter(
    (r) =>
      (!input.areaId || r.areaId === input.areaId) &&
      (!query ||
        [
          r.fecha,
          formatVisitDate(r.fecha),
          r.franja ?? '',
          r.franja?.replace('-', ' – ') ?? '',
          ...(r.cierre
            ? [
                r.cierre.fechaRealizada,
                formatVisitDate(r.cierre.fechaRealizada),
                findingSummary(r.cierre.pendientes, r.cierre.total),
              ]
            : [replyLabels[r.respuesta ?? 'ninguna']]),
          r.placa,
          r.equipo,
          r.area,
          r.custodio ?? 'Sin custodio registrado',
        ].some((text) => normalized(text).includes(query))),
  );
  found.sort(
    (a, b) =>
      (b.cierre?.fechaRealizada ?? '').localeCompare(a.cierre?.fechaRealizada ?? '') ||
      a.fecha.localeCompare(b.fecha) ||
      (a.franja ?? '').localeCompare(b.franja ?? '') ||
      a.placa.localeCompare(b.placa, 'es') ||
      a.id.localeCompare(b.id),
  );
  const page = Math.min(input.page, Math.max(1, Math.ceil(found.length / 10)));
  return {
    items: found.slice(10 * (page - 1), 10 * page),
    areas,
    total: found.length,
    page,
    sinAreas,
  };
}

export const listMaintenanceVisits = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    const identity = adminIdentity(request.auth);
    if (!identity) throw new HttpsError('unauthenticated', 'Se requiere iniciar sesión.');
    const mine = request.data?.operation === 'listMine';
    const denied = () =>
      new HttpsError(
        'permission-denied',
        mine ? 'Se requiere Ver propios.' : 'Se requiere Ver mantenimientos generales.',
      );
    if (!identity.authorized) throw denied();
    const input = mine
      ? personalFilters(request.data)
      : request.data?.operation === 'assetHistory'
        ? historyFilters(request.data)
        : filters(request.data);
    return db.runTransaction(
      async (tx) => {
        const profiles = await tx.get(
          db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
        );
        const person = profiles.size === 1 ? profiles.docs[0] : undefined;
        const profile = person?.data();
        if (
          !person ||
          !profile ||
          profile['rol'] !== identity.role ||
          !canonicalPermissionFromData(
            profile,
            mine ? 'misMantenimientos' : 'mantenimientos',
            'ver',
          )
        )
          throw denied();
        if ('operation' in input) {
          if (input.operation === 'assetHistory') {
            if (!canonicalPermissionFromData(profile, 'activos', 'ver'))
              throw new HttpsError('permission-denied', 'Se requiere Ver Activos.');
            return assetHistory(
              tx,
              input,
              identity.role === 'admin' ? null : assignedAreas(profile['areaIds']),
            );
          }
          if (input.vista === 'realizadas')
            return personalPage(await personalCompletions(tx, person.id), input);
          const domain = institutionalDomain.value(),
            token = request.auth?.token;
          const email = token?.email_verified === true ? address(token.email, domain) : null;
          const category = process.env['MANTENIMIENTO_CATEGORIA_ID'];
          if (!validDocumentId(category))
            throw new HttpsError('failed-precondition', 'Revise la configuración de Computadora.');
          const own = await personalAppointments(
            tx,
            (await scheduledAssets(tx, null)).filter((asset) =>
              inventoryViewTypes('activo').includes(asset.get('tipoEstado')),
            ),
            category,
            person.id,
            !!email && address(profile['correo'], domain) === email,
          );
          return personalPage(own, input);
        }
        const areas = identity.role === 'admin' ? null : assignedAreas(profile['areaIds']);
        if (input.vista === 'realizadas' || input.vista === 'pendientes')
          return list(
            await completedRows(tx, areas, input.vista === 'pendientes'),
            input,
            areas?.length === 0,
          );
        const category = process.env['MANTENIMIENTO_CATEGORIA_ID'];
        if (!validDocumentId(category))
          throw new HttpsError('failed-precondition', 'Revise la configuración de Computadora.');
        const scheduled = await rows(tx, areas, category);
        const exceptions = scheduled.filter((row) => row.soloCancelacion);
        const result = list(
          input.vista === 'regularizar'
            ? exceptions
            : scheduled.filter((row) => !row.soloCancelacion),
          input,
          areas?.length === 0,
        );
        return exceptions.length ? { ...result, porRegularizar: exceptions.length } : result;
      },
      { readOnly: true },
    );
  },
);
