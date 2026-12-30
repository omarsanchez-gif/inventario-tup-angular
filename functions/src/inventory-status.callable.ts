import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore } from './authorization-runtime.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { statusTypes } from './inventory-statuses.js';

import { inventoryOptions } from './inventory-create.js';
import { editValues, parseEditDraft, saveAssetEdit } from './inventory-edit.js';

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise los datos de la edición.');
}
function unavailable(): never {
  throw new HttpsError('not-found', 'Bien no disponible.');
}

type Request =
  | { operation: 'prepare'; id: string }
  | { operation: 'prepareEdit'; id: string; page?: unknown }
  | {
      operation: 'edit';
      id: string;
      draft: ReturnType<typeof parseEditDraft>;
      expectedVersion: number;
      solicitudId: string;
    }
  | {
      operation: 'update';
      id: string;
      estado: string;
      expectedVersion: number;
      solicitudId: string;
    };

function parse(raw: unknown): Request {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid();
  const { operation, id, estado, expectedVersion, solicitudId } = raw as Record<string, unknown>;
  if (!validDocumentId(id)) invalid();
  const keys = Object.keys(raw);
  if (operation === 'prepare' && keys.length === 2) return { operation, id };
  if (operation === 'prepareEdit' && keys.every((k) => ['operation', 'id', 'page'].includes(k)))
    return { operation, id, page: (raw as Record<string, unknown>)['page'] };
  if (
    (operation !== 'update' && operation !== 'edit') ||
    keys.length !== 5 ||
    typeof expectedVersion !== 'number' ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    typeof solicitudId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId)
  )
    invalid();
  if (operation === 'edit')
    return {
      operation,
      id,
      draft: parseEditDraft((raw as Record<string, unknown>)['draft']),
      expectedVersion,
      solicitudId,
    };
  if (typeof estado !== 'string' || !statusTypes.has(estado)) invalid();
  return { operation, id, estado, expectedVersion, solicitudId };
}

export const updateInventoryAssetStatus = onCall(
  {
    region: 'us-central1',
    invoker: 'public',
    minInstances: 0,
    maxInstances: 20,
  },
  async (request) => {
    const caller = adminIdentity(request.auth);
    if (!caller) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    const denied = () =>
      new HttpsError('permission-denied', 'Se requiere permiso para editar activos.');
    if (!caller.authorized) throw denied();
    const input = parse(request.data);
    const db = firestore;
    const options = input.operation === 'prepareEdit' ? { readOnly: true as const } : undefined;
    return db.runTransaction(async (tx) => {
      const profiles = await tx.get(
        db.collection('usuarios').where('uid', '==', caller.uid).limit(2),
      );
      const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
      if (
        !profile ||
        profile['rol'] !== caller.role ||
        !canonicalPermissionFromData(profile, 'activos', 'editar')
      )
        throw denied();

      const ref = db.collection('activos').doc(input.id);
      const snapshot = await tx.get(ref);
      const asset = snapshot.data();
      const scope = profile['rol'] === 'admin' ? null : assignedAreas(profile['areaIds']);
      const area = asset?.['areaId'];
      if (
        !asset ||
        !validDocumentId(area) ||
        ![...statusTypes.values()].includes(asset['tipoEstado']) ||
        (scope && !scope.includes(area))
      )
        unavailable();
      const source = await tx.get(db.collection('areas').doc(area));
      if (!source.exists) unavailable();

      const version = asset['versionEstado'] === undefined ? 0 : asset['versionEstado'];
      if (!Number.isSafeInteger(version) || version < 0 || version >= Number.MAX_SAFE_INTEGER)
        throw new HttpsError('failed-precondition', 'Revise la versión del bien.');
      const anterior = asset['estado'] ?? null;
      const tipoAnterior = asset['tipoEstado'];
      if (input.operation === 'prepare')
        return { estado: anterior, version, estados: [...statusTypes.keys()] };
      if (input.operation === 'prepareEdit')
        return {
          ...(await inventoryOptions(
            db,
            tx,
            scope,
            ['edit', caller.uid, caller.role, input.id],
            input.page,
            asset['modeloId'],
          )),
          placa: asset['placa'] ?? null,
          draft: editValues(asset),
          custodiaAbierta: Boolean(asset['custodiaId']),
          version,
        };
      if (input.operation === 'edit')
        return saveAssetEdit(db, tx, snapshot, source, scope, caller.uid, version, input);
      const event = ref.collection('cambios_estado').doc(input.solicitudId);
      const previous = (await tx.get(event)).data();
      const result = { id: ref.id, view: tipoAnterior === 'archived' ? 'historico' : 'activo' };
      if (
        previous &&
        !previous['huella'] &&
        previous['uid'] === caller.uid &&
        previous['nuevo'] === input.estado &&
        previous['version'] === input.expectedVersion + 1
      )
        return result;
      if (previous || version !== input.expectedVersion)
        throw new HttpsError('failed-precondition', 'El estado cambió. Vuelva a abrir la edición.');
      const tipoNuevo = statusTypes.get(input.estado)!;
      if (asset['mantenimientoProgramadoId'] && tipoNuevo === 'archived')
        throw new HttpsError(
          'failed-precondition',
          'Cierre o cancele la visita antes de archivar.',
          { code: 'visita-pendiente' },
        );
      if (asset['custodiaId'] && tipoNuevo === 'archived')
        throw new HttpsError('failed-precondition', 'Registre la devolución antes de archivar.');
      if (input.estado === anterior && tipoAnterior === tipoNuevo) return result;
      tx.update(db.collection('areas').doc(area), {
        revisionBusquedaActivos: FieldValue.serverTimestamp(),
      });
      tx.update(ref, { estado: input.estado, tipoEstado: tipoNuevo, versionEstado: version + 1 });
      tx.create(event, {
        anterior,
        tipoAnterior,
        nuevo: input.estado,
        tipoNuevo,
        areaId: area,
        campusId: source.get('campusId') ?? null,
        areaNombre: source.get('nombre') ?? null,
        uid: caller.uid,
        fecha: FieldValue.serverTimestamp(),
        version: version + 1,
      });
      return { id: ref.id, view: tipoNuevo === 'archived' ? 'historico' : 'activo' };
    }, options);
  },
);
