import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { currentHolderNames, readLabels } from './inventory-search.js';
import { inventoryViewTypes } from './inventory-scope.js';
import { validVisitDate, type ScheduleCandidate } from './maintenance-schedule.js';

export async function listScheduleCandidates(
  db: Firestore,
  tx: Transaction,
  categoryId: string,
  allowedAreas: string[] | null,
): Promise<ScheduleCandidate[]> {
  if (allowedAreas?.length === 0) return [];
  const category = await tx.get(db.collection('categorias').doc(categoryId));
  if (!category.exists) return [];
  const models = await tx.get(
    db.collection('modelos_activos').where('categoriaId', '==', categoryId).select(),
  );
  const modelIds = new Set(models.docs.map((model) => model.id));
  if (!modelIds.size) return [];
  const field = allowedAreas ? 'areaId' : 'modeloId';
  const keys = allowedAreas ?? [...modelIds];
  const types = inventoryViewTypes('activo');
  const queries = [];
  const assets: FirebaseFirestore.DocumentSnapshot[] = [];
  for (let i = 0; i < keys.length; i += 30) {
    const query = db
      .collection('activos')
      .where(field, 'in', keys.slice(i, i + 30))
      .select(
        'placa',
        'nombre',
        'areaId',
        'modeloId',
        'tipoEstado',
        'custodiaId',
        'responsableNombre',
        'mantenimientoProgramadoId',
      );
    queries.push(tx.get(query));
    if (queries.length === 8 || i + 30 >= keys.length) {
      const pages = await Promise.all(queries.splice(0));
      for (const page of pages)
        for (const asset of page.docs)
          if (modelIds.has(asset.get('modeloId')) && types.includes(asset.get('tipoEstado')))
            assets.push(asset);
    }
  }
  const [areas, visits, holders] = await Promise.all([
    readLabels(
      db,
      tx,
      'areas',
      assets.map((asset) => asset.get('areaId')),
      ['nombre'],
    ),
    readLabels(
      db,
      tx,
      'mantenimientos',
      assets.map((asset) => asset.get('mantenimientoProgramadoId')),
      ['activoId', 'estado', 'version', 'fechaProgramada', 'franja'],
    ),
    currentHolderNames(tx, assets),
  ]);
  const areaNames = new Map(areas.map((area) => [area.id, area.get('nombre') ?? '']));
  const appointments = new Map(visits.map((visit) => [visit.id, visit]));
  const items: ScheduleCandidate[] = [];
  for (const asset of assets) {
    const areaId = asset.get('areaId');
    if (!areaNames.has(areaId)) continue;
    const pointer = asset.get('mantenimientoProgramadoId');
    const record = appointments.get(pointer);
    if (
      pointer != null &&
      (!record ||
        record.get('activoId') !== asset.id ||
        record.get('estado') !== 'programada' ||
        !Number.isSafeInteger(record.get('version')) ||
        record.get('version') < 1 ||
        !validVisitDate(record.get('fechaProgramada')))
    )
      continue;
    items.push({
      id: asset.id,
      placa: asset.get('placa'),
      nombre: asset.get('nombre') ?? '',
      areaId,
      area: areaNames.get(areaId),
      custodio: holders.get(asset.id) ?? null,
      visita: record
        ? {
            id: record.id,
            fecha: record.get('fechaProgramada'),
            ...(record.get('franja') ? { franja: record.get('franja') } : {}),
            version: record.get('version'),
          }
        : null,
    });
  }
  return items.sort(
    (a, b) => a.placa.localeCompare(b.placa, 'es', { numeric: true }) || a.id.localeCompare(b.id),
  );
}
