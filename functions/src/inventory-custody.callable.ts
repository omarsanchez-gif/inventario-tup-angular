import { physicalOptions, destination, requireDestination } from './custody-destination.js';
import { createHash } from 'node:crypto';
import { FieldValue, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db } from './authorization-runtime.js';
import { MAX_SUPPORTED_USERS } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, normalizeInventoryKey, validDocumentId } from './inventory-scope.js';

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise la solicitud de custodia.');
}
function conflict(message: string): never {
  throw new HttpsError('failed-precondition', message);
}
function denied(): never {
  throw new HttpsError('permission-denied', 'Se requiere Asignar en el área del activo.');
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(v);

function requiredName(record: DocumentSnapshot, field = 'nombre'): string {
  const value = record.get(field);
  if (typeof value !== 'string' || !value.trim())
    conflict('Revise los datos de los catálogos del activo.');
  return value;
}

// Resolve the policy from the same snapshot as the custody, never from the form or list cache.
async function deliveryDecision(
  tx: Transaction,
  area: DocumentSnapshot,
  modelId: unknown,
  assetId: string,
  custodyId: string,
) {
  const campusId = area.get('campusId');
  if (!validDocumentId(modelId) || !validDocumentId(campusId))
    conflict('Revise el modelo y el campus del activo.');
  const [model, campus] = await tx.getAll(
    db.collection('modelos_activos').doc(modelId),
    db.collection('campus').doc(campusId),
  );
  if (!model?.exists || !campus?.exists) conflict('Revise el modelo y el campus del activo.');
  const categoryId = model.get('categoriaId');
  if (!validDocumentId(categoryId)) conflict('Revise el modelo y su categoría.');
  const category = await tx.get(db.collection('categorias').doc(categoryId));
  const required: unknown = category.get('requiereResponsiva');
  if (!category.exists || (required !== undefined && typeof required !== 'boolean'))
    conflict('Revise la configuración de la categoría del activo.');
  return {
    requiereResponsiva: required === true,
    responsivaId:
      required === true
        ? createHash('sha256')
            .update(JSON.stringify([assetId, custodyId]))
            .digest('hex')
        : null,
    modeloId: modelId,
    modeloNombre: requiredName(model),
    categoriaId: categoryId,
    categoriaNombre: requiredName(category),
    areaNombre: requiredName(area),
    campusId,
    campusNombre: requiredName(campus),
    campusCodigo: requiredName(campus, 'codigo'),
  };
}

export const manageInventoryCustody = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    const operator = adminIdentity(request.auth);
    if (!operator) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    if (!operator.authorized) denied();
    const raw = request.data as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid();
    const {
      operation,
      id,
      term,
      recipientId,
      custodyId,
      expectedVersion,
      solicitudId,
      confirmarDisponibilidad,
    } = raw;
    if (!validDocumentId(id)) invalid();
    const keys = Object.keys(raw).length;
    const requestedPage = raw['page'] === undefined ? 1 : raw['page'];
    const physical = raw['destination'] === 'area';
    if (operation === 'physical' || operation === 'recipients') {
      if (keys !== 2) invalid();
    } else if (operation === 'search') {
      if (
        Object.keys(raw).some((key) => !['operation', 'id', 'term', 'page'].includes(key)) ||
        typeof term !== 'string' ||
        term.length > 100 ||
        typeof requestedPage !== 'number' ||
        !Number.isSafeInteger(requestedPage) ||
        requestedPage < 1
      )
        invalid();
    } else {
      if (
        !uuid(solicitudId) ||
        typeof expectedVersion !== 'number' ||
        !Number.isSafeInteger(expectedVersion) ||
        expectedVersion < 0
      )
        invalid();
      if (operation === 'assign') {
        if (
          keys !== (physical ? 7 : 6) ||
          !validDocumentId(recipientId) ||
          typeof confirmarDisponibilidad !== 'boolean'
        )
          invalid();
      } else if (operation !== 'return' || keys !== 5 || !validDocumentId(custodyId)) invalid();
    }
    const result = db.runTransaction(async (tx) => {
      const profiles = await tx.get(
        db.collection('usuarios').where('uid', '==', operator.uid).limit(2),
      );
      const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
      if (
        !profile ||
        profile['rol'] !== operator.role ||
        !canonicalPermissionFromData(profile, 'activos', 'ver') ||
        !canonicalPermissionFromData(profile, 'activos', 'asignar')
      )
        denied();
      const ref = db.collection('activos').doc(id);
      const asset = (await tx.get(ref)).data();
      const area = asset?.['areaId'];
      if (
        !asset ||
        !validDocumentId(area) ||
        (profile['rol'] !== 'admin' && !assignedAreas(profile['areaIds']).includes(area))
      )
        throw new HttpsError('not-found', 'Bien no disponible.');
      const areaRecord = await tx.get(db.collection('areas').doc(area));
      if (!areaRecord.exists) throw new HttpsError('not-found', 'Bien no disponible.');
      const scope = profile['rol'] === 'admin' ? null : assignedAreas(profile['areaIds']);
      if (asset['areaDestinoId'] != null) requireDestination(scope, asset['areaDestinoId']);
      if (operation === 'physical') return physicalOptions(db, tx, scope);
      if (operation === 'recipients' || operation === 'search') {
        const users = await tx.get(
          db
            .collection('usuarios')
            .where('activo', '==', true)
            .select('nombre', 'correo')
            .limit(MAX_SUPPORTED_USERS + 1),
        );
        if (users.size > MAX_SUPPORTED_USERS)
          throw new HttpsError('resource-exhausted', 'Revise la capacidad del directorio.');
        const query = typeof term === 'string' ? normalizeInventoryKey(term) : '';
        const items = users.docs
          .map((d) => ({
            id: d.id,
            nombre: String(d.get('nombre') ?? ''),
            correo: String(d.get('correo') ?? ''),
          }))
          .filter(
            (u) =>
              !query ||
              normalizeInventoryKey(u.nombre).includes(query) ||
              normalizeInventoryKey(u.correo).includes(query),
          )
          .sort(
            (a, b) =>
              a.nombre.localeCompare(b.nombre, 'es') ||
              a.correo.localeCompare(b.correo) ||
              a.id.localeCompare(b.id),
          );
        if (operation === 'recipients') return { items };
        const pageSize = 10;
        const page = Math.min(
          Number(requestedPage),
          Math.max(1, Math.ceil(items.length / pageSize)),
        );
        return {
          items: items.slice((page - 1) * pageSize, page * pageSize),
          page,
          total: items.length,
        };
      }
      const assignment = operation === 'assign';
      if (physical) requireDestination(scope, recipientId);
      const eventRef = ref
        .collection('custodias')
        .doc(String(assignment ? solicitudId : custodyId));
      const event = (await tx.get(eventRef)).data();
      if (
        assignment &&
        event &&
        event['uidEntrega'] === operator.uid &&
        event[physical ? 'areaDestinoId' : 'usuarioId'] === recipientId &&
        event['versionEntrega'] === Number(expectedVersion) + 1 &&
        event['confirmarDisponibilidad'] === confirmarDisponibilidad
      )
        return { id };
      if (
        !assignment &&
        event?.['solicitudDevolucion'] === solicitudId &&
        event?.['uidDevolucion'] === operator.uid &&
        event?.['versionDevolucion'] === Number(expectedVersion) + 1
      )
        return { id };
      const version = asset['versionEstado'] === undefined ? 0 : asset['versionEstado'];
      if (
        version !== expectedVersion ||
        !Number.isSafeInteger(version) ||
        version >= Number.MAX_SAFE_INTEGER
      )
        conflict('La ficha cambió. Vuelva a abrirla.');
      let holderName: string | null = null;
      const change = {
        versionEstado: version + 1,
        asignado: assignment,
        areaDestinoId: assignment && physical ? recipientId : null,
        custodiaId: assignment ? eventRef.id : null,
      };
      if (assignment) {
        if (
          event ||
          asset['custodiaId'] ||
          asset['tipoEstado'] !== 'deployable' ||
          (asset['asignado'] !== false &&
            !(asset['asignado'] == null && confirmarDisponibilidad === true))
        )
          conflict('El activo no está disponible para entregar.');
        const target = await destination(db, tx, scope, physical, String(recipientId));
        const recipient = target.doc,
          person = recipient.ref;
        holderName = target.nombre;
        const policy = await deliveryDecision(tx, areaRecord, asset['modeloId'], id, eventRef.id);
        const decision = physical
          ? { ...policy, requiereResponsiva: false, responsivaId: null }
          : policy;
        const fechaEntrega = FieldValue.serverTimestamp();
        if (decision.responsivaId) {
          tx.create(db.collection('responsivas').doc(decision.responsivaId), {
            activoId: id,
            custodiaId: eventRef.id,
            usuarioId: person.id,
            areaId: area,
            fechaEntrega,
            requiereResponsiva: true,
            estado: 'pendiente',
            version: 1,
            emisionVigenteId: null,
          });
        }
        tx.create(eventRef, {
          procedencia: 'tup',
          ...target.fields,
          vigencia: 'vigente',
          ...decision,

          nombre: holderName,
          areaEntrega: area,
          uidEntrega: operator.uid,
          operadorEntrega: profile['nombre'] ?? null,
          fechaEntrega,
          versionEntrega: version + 1,
          confirmarDisponibilidad,
        });
        if (!physical && recipient.get('conHistorialCustodia') !== true)
          tx.update(person, { conHistorialCustodia: true });
      } else {
        if (
          !event ||
          event['fechaDevolucion'] ||
          (event['vigencia'] != null && event['vigencia'] !== 'vigente') ||
          asset['custodiaId'] !== custodyId ||
          asset['asignado'] !== true
        )
          conflict('La entrega ya no está vigente.');
        if (event['tipoDestino'] === 'area') requireDestination(scope, event['areaDestinoId']);
        const receiptId = event['responsivaId'];
        const receipt =
          typeof receiptId === 'string' &&
          receiptId ===
            createHash('sha256')
              .update(JSON.stringify([id, eventRef.id]))
              .digest('hex')
            ? await tx.get(db.collection('responsivas').doc(receiptId))
            : null;
        tx.update(eventRef, {
          procedenciaSalida: 'tup',
          vigencia: 'devuelta',
          ...(receipt?.exists
            ? {
                estadoDocumentalAlDevolver: receipt.get('estado'),
                placaDevolucion: asset['placa'] ?? '',
                nombreActivoDevolucion: asset['nombre'] ?? '',
              }
            : {}),
          areaDevolucion: area,
          uidDevolucion: operator.uid,
          operadorDevolucion: profile['nombre'] ?? null,
          fechaDevolucion: FieldValue.serverTimestamp(),
          versionDevolucion: version + 1,
          solicitudDevolucion: solicitudId,
        });
      }
      tx.update(ref, { ...change, responsableNombre: holderName });
      tx.update(db.collection('areas').doc(area), {
        revisionBusquedaActivos: FieldValue.serverTimestamp(),
      });
      return { id };
    });
    return result.catch((error: unknown) => {
      // Firestore ALREADY_EXISTS on a create must not replace the original record.
      if (error instanceof Error && 'code' in error && error.code === 6)
        conflict('La entrega ya tiene un registro. Actualice la ficha.');
      throw error;
    });
  },
);
