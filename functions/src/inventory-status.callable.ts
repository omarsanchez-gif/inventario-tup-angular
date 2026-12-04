import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore } from './authorization-runtime.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { statusTypes } from './inventory-statuses.js';

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise los datos del cambio de estado.');
}
function unavailable(): never {
  throw new HttpsError('not-found', 'Bien no disponible.');
}

type Request =
  | { operation: 'prepare'; id: string }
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
  if (
    operation !== 'update' ||
    keys.length !== 5 ||
    typeof estado !== 'string' ||
    !statusTypes.has(estado) ||
    typeof expectedVersion !== 'number' ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    typeof solicitudId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId)
  )
    invalid();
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
      const asset = (await tx.get(ref)).data();
      const area = asset?.['areaId'];
      if (
        !asset ||
        !validDocumentId(area) ||
        ![...statusTypes.values()].includes(asset['tipoEstado']) ||
        (profile['rol'] !== 'admin' && !assignedAreas(profile['areaIds']).includes(area))
      )
        unavailable();
      if (!(await tx.get(db.collection('areas').doc(area))).exists) unavailable();

      const version = asset['versionEstado'] === undefined ? 0 : asset['versionEstado'];
      if (!Number.isSafeInteger(version) || version < 0 || version >= Number.MAX_SAFE_INTEGER)
        throw new HttpsError('failed-precondition', 'Revise la versión del bien.');
      const anterior = asset['estado'] ?? null;
      const tipoAnterior = asset['tipoEstado'];
      if (input.operation === 'prepare')
        return { estado: anterior, version, estados: [...statusTypes.keys()] };
      const event = ref.collection('cambios_estado').doc(input.solicitudId);
      const previous = (await tx.get(event)).data();
      const result = { id: ref.id, view: tipoAnterior === 'archived' ? 'historico' : 'activo' };
      if (
        previous &&
        previous['uid'] === caller.uid &&
        previous['nuevo'] === input.estado &&
        previous['version'] === input.expectedVersion + 1
      )
        return result;
      if (previous || version !== input.expectedVersion)
        throw new HttpsError('failed-precondition', 'El estado cambió. Vuelva a abrir la edición.');
      const tipoNuevo = statusTypes.get(input.estado)!;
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
        uid: caller.uid,
        fecha: FieldValue.serverTimestamp(),
        version: version + 1,
      });
      return { id: ref.id, view: tipoNuevo === 'archived' ? 'historico' : 'activo' };
    });
  },
);
