import type { Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { firestore as db } from './authorization-runtime.js';
import { inventoryViewTypes, validDocumentId } from './inventory-scope.js';
import { validInterval } from './maintenance-hours.js';
import type { AssetHistoryRequest, AssetMaintenanceHistory } from './maintenance-overview.js';
import { validVisitDate } from './maintenance-schedule.js';

export function historyFilters(data: Record<string, unknown>): AssetHistoryRequest {
  const { operation, activoId, view, page } = data;
  if (
    Array.isArray(data) ||
    Object.keys(data).length !== 4 ||
    operation !== 'assetHistory' ||
    !validDocumentId(activoId) ||
    (view !== 'activo' && view !== 'historico') ||
    typeof page !== 'number' ||
    !Number.isSafeInteger(page) ||
    page < 1
  )
    throw new HttpsError('invalid-argument', 'Revise la solicitud de historial.');
  return { operation, activoId, view, page };
}

async function isComputer(tx: Transaction, model: unknown) {
  const category = process.env['MANTENIMIENTO_CATEGORIA_ID'];
  if (!validDocumentId(model) || !validDocumentId(category)) return false;
  const [modelDoc, categoryDoc] = await tx.getAll(
    db.collection('modelos_activos').doc(model),
    db.collection('categorias').doc(category),
    { fieldMask: ['categoriaId'] },
  );
  return !!categoryDoc?.exists && modelDoc?.get('categoriaId') === category;
}

export async function assetHistory(
  tx: Transaction,
  input: AssetHistoryRequest,
  areas: string[] | null,
): Promise<AssetMaintenanceHistory> {
  const asset = await tx.get(db.collection('activos').doc(input.activoId));
  const allowed = (id: unknown): id is string =>
    validDocumentId(id) && (!areas || areas.includes(id));
  const area = asset.get('areaId');
  if (
    !allowed(area) ||
    !inventoryViewTypes(input.view).includes(asset.get('tipoEstado')) ||
    !(await tx.get(db.collection('areas').doc(area))).exists
  )
    throw new HttpsError('not-found', 'La ficha no está disponible.');

  const visitId = asset.get('mantenimientoProgramadoId');
  const [visits, eligible] = await Promise.all([
    tx.get(
      db
        .collection('mantenimientos')
        .where('activoId', '==', asset.id)
        .select(
          'estado',
          'fechaProgramada',
          'franja',
          'cierre.areaId',
          'cierre.area',
          'cierre.tecnico',
          'cierre.fechaRealizada',
          'cierre.observaciones',
          'cierre.pendientes',
          'cierre.total',
        ),
    ),
    input.view === 'activo' && validDocumentId(visitId) && isComputer(tx, asset.get('modeloId')),
  ]);
  let programada: AssetMaintenanceHistory['programada'] = null;
  const items: AssetMaintenanceHistory['items'] = [];
  for (const visit of visits.docs) {
    const state = visit.get('estado');
    if (state === 'programada' && eligible && visit.id === visitId) {
      const fecha = visit.get('fechaProgramada'),
        franja = visit.get('franja');
      if (validVisitDate(fecha))
        programada = { fecha, ...(validInterval(franja) ? { franja } : {}) };
    }
    const c = visit.get('cierre');
    if (state !== 'realizada' || !allowed(c?.areaId) || !validVisitDate(c.fechaRealizada)) continue;
    const { fechaRealizada, tecnico, area, observaciones, pendientes, total } = c;
    if (
      typeof tecnico !== 'string' ||
      typeof area !== 'string' ||
      !Number.isSafeInteger(pendientes) ||
      !Number.isSafeInteger(total) ||
      pendientes < 0 ||
      pendientes > total
    )
      continue;
    items.push({
      fechaRealizada,
      tecnico,
      area,
      observaciones: typeof observaciones === 'string' ? observaciones.trim() : '',
      pendientes,
      total,
    });
  }
  // Firestore devuelve empates en orden de documento. El ordenamiento estable conserva ese desempate.
  items.sort((a, b) => b.fechaRealizada.localeCompare(a.fechaRealizada));
  const page = Math.min(input.page, Math.max(1, Math.ceil(items.length / 10)));
  return { programada, items: items.slice(10 * (page - 1), 10 * page), total: items.length, page };
}
