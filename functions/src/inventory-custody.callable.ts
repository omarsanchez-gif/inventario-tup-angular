import { visitImpact, changeVisitHolder } from './custody-visit.js';
import { isOpenCustody, accreditedDelivery } from './custody-evidence.js';
import { gmailSecret } from './maintenance-gmail.js';
import { matchesCustody } from './responsiva-scope.js';
import { physicalOptions, destination, requireDestination } from './custody-destination.js';
import { createHash } from 'node:crypto';
import { FieldValue, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db, institutionalDomain } from './authorization-runtime.js';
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
  if (
    !model?.exists ||
    !campus?.exists ||
    area.get('activo') === false ||
    model.get('activo') === false ||
    campus.get('activo') === false
  )
    conflict('Revise el modelo y el campus del activo.');
  const categoryId = model.get('categoriaId');
  if (!validDocumentId(categoryId)) conflict('Revise el modelo y su categoría.');
  const category = await tx.get(db.collection('categorias').doc(categoryId));
  const required: unknown = category.get('requiereResponsiva');
  if (
    !category.exists ||
    category.get('activo') === false ||
    (required !== undefined && typeof required !== 'boolean')
  )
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
  {
    region: 'us-central1',
    invoker: 'public',
    minInstances: 0,
    maxInstances: 20,
    secrets:
      process.env['MANTENIMIENTO_GMAIL_INSTITUCIONAL'] === 'invitaciones' &&
      process.env['FUNCTIONS_EMULATOR'] !== 'true'
        ? [gmailSecret]
        : [],
  },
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
    if (operation === 'impact' || operation === 'physical' || operation === 'recipients') {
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
      const permitted = [
        'id',
        'operation',
        'expectedVersion',
        'solicitudId',
        'revisionVisita',
        'revisado',
      ];
      if (operation === 'transfer' || operation === 'return') {
        if (!validDocumentId(custodyId)) invalid();
        permitted.push('custodyId');
      }
      if (operation === 'assign' || operation === 'transfer') {
        if (!validDocumentId(recipientId) || ('destination' in raw && !physical)) invalid();
        permitted.push('recipientId', 'destination');
        if (physical) permitted.push('revisionDestino');
        if (operation === 'assign') {
          if (typeof confirmarDisponibilidad !== 'boolean') invalid();
          permitted.push('confirmarDisponibilidad');
        }
      } else if (operation !== 'return') invalid();
      if (
        Object.keys(raw).some((k) => !permitted.includes(k)) ||
        ('revisionVisita' in raw &&
          (typeof raw['revisionVisita'] !== 'string' ||
            !/^[a-f0-9]{64}$/u.test(raw['revisionVisita']))) ||
        ('revisado' in raw && (!raw['revisionVisita'] || raw['revisado'] !== true))
      )
        invalid();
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
      const assetSnapshot = await tx.get(ref);
      const asset = assetSnapshot.data();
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
      if (operation === 'impact')
        return { impact: (await visitImpact(tx, assetSnapshot, profile))?.info ?? null };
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
      if (!uuid(solicitudId) || typeof expectedVersion !== 'number') invalid();
      const opening = operation !== 'return',
        closing = operation !== 'assign';
      const targetId = opening ? String(recipientId) : null;
      if (physical) requireDestination(scope, targetId);
      // A request belongs to a single asset, just like the custody it opens or closes.
      const requestRef = ref.collection('operaciones_custodia').doc(solicitudId);
      const digest = createHash('sha256')
        .update(
          JSON.stringify([
            operator.uid,
            id,
            operation,
            expectedVersion,
            custodyId,
            targetId,
            physical,
            confirmarDisponibilidad,
            raw['revisionVisita'],
            raw['revisado'],
            ...(physical && raw['revisionDestino'] !== undefined ? [raw['revisionDestino']] : []),
          ]),
        )
        .digest('hex');
      const prior = await tx.get(requestRef);
      if (prior.exists) {
        if (prior.get('huella') !== digest) conflict('La solicitud ya se utilizó.');
        for (const a of prior.get('areas')) requireDestination(scope, a);
        return { id };
      }
      const history = ref.collection('custodias');
      const previous = closing ? await tx.get(history.doc(String(custodyId))) : null;
      const next = opening ? history.doc(solicitudId) : null;
      const existing = next ? await tx.get(next) : null;
      if (previous?.get('tipoDestino') === 'area')
        requireDestination(scope, previous.get('areaDestinoId'));
      // Prior releases stored the request on the delivery itself.
      if (
        !closing &&
        existing?.exists &&
        !existing.get('anterior') &&
        existing.get('uidEntrega') === operator.uid &&
        existing.get('usuarioId') === targetId &&
        !physical &&
        existing.get('versionEntrega') === expectedVersion + 1 &&
        existing.get('confirmarDisponibilidad') === confirmarDisponibilidad
      )
        return { id };
      if (
        !opening &&
        previous?.get('solicitudDevolucion') === solicitudId &&
        previous.get('uidDevolucion') === operator.uid &&
        previous.get('versionDevolucion') === expectedVersion + 1 &&
        previous.get('vigencia') !== 'transferida'
      )
        return { id };
      const version = asset['versionEstado'] ?? 0;
      if (
        version !== expectedVersion ||
        expectedVersion >= Number.MAX_SAFE_INTEGER ||
        asset['tipoEstado'] === 'archived' ||
        existing?.exists
      )
        conflict('La ficha cambió. Vuelva a abrirla.');
      if (
        !closing &&
        (asset['custodiaId'] != null ||
          asset['areaDestinoId'] != null ||
          (asset['asignado'] !== false &&
            !(asset['asignado'] == null && confirmarDisponibilidad === true)))
      )
        conflict('El activo no está disponible para entregar.');
      if (opening && asset['tipoEstado'] !== 'deployable')
        conflict('El activo no está disponible para entregar.');
      if (previous) {
        const fromArea = previous.get('tipoDestino') === 'area';
        if (
          asset['custodiaId'] !== previous.id ||
          asset['asignado'] !== true ||
          !isOpenCustody(previous) ||
          !accreditedDelivery(previous) ||
          (previous.get('areaDestinoId') ?? null) !== (asset['areaDestinoId'] ?? null) ||
          (fromArea
            ? previous.get('usuarioId') != null
            : !validDocumentId(previous.get('usuarioId')) || previous.get('areaDestinoId') != null)
        )
          conflict('La entrega ya no está vigente o requiere revisión.');
        if (opening && previous.get(physical ? 'areaDestinoId' : 'usuarioId') === targetId)
          conflict('Elija un destino distinto.');
      }
      const receiptId = previous?.get('responsivaId');
      if (previous?.get('requiereResponsiva') === true && !validDocumentId(receiptId))
        conflict('Revise el expediente.');
      let receipt: DocumentSnapshot | null = null;
      if (receiptId != null && previous) {
        if (
          receiptId !==
          createHash('sha256')
            .update(JSON.stringify([id, previous.id]))
            .digest('hex')
        )
          conflict('Revise el expediente.');
        receipt = await tx.get(db.collection('responsivas').doc(receiptId));
        if (!receipt.exists || !matchesCustody(receipt, previous, id))
          conflict('Revise el expediente.');
      }
      const target = targetId ? await destination(db, tx, scope, physical, targetId) : null;
      if (
        physical &&
        (!target?.revisionDestino || target.revisionDestino !== raw['revisionDestino'])
      )
        conflict('El destino cambió. Vuelva a consultar el campus y confirme la entrega.');
      const decision = next
        ? await deliveryDecision(tx, areaRecord, asset['modeloId'], id, next.id)
        : null;
      const impact = await visitImpact(tx, assetSnapshot, profile);
      if (impact?.info.token !== raw['revisionVisita'])
        conflict('La agenda cambió. Revise el mantenimiento.');
      const stamp = FieldValue.serverTimestamp();
      const notify = impact
        ? changeVisitHolder(tx, impact, assetSnapshot, {
            operator: operator.uid,
            requestId: solicitudId,
            custody: next?.id ?? null,
            person: physical ? null : (target?.doc ?? null),
            physical,
            reviewed: raw['revisado'] === true,
            domain: institutionalDomain.value(),
          })
        : undefined;
      const areas = [
        ...new Set(
          [area, asset['areaDestinoId'], target?.fields.areaDestinoId].filter(validDocumentId),
        ),
      ];
      tx.create(requestRef, {
        huella: digest,
        activoId: id,
        areas,
        ...(physical ? { revisionDestino: target?.revisionDestino } : {}),
        operador: operator.uid,
        accion: operation,
        origen: previous?.id ?? null,
        destino: next?.id ?? null,
        versionAnterior: version,
        version: version + 1,
        fecha: stamp,
        procedencia: 'tup',
      });
      if (previous)
        tx.update(previous.ref, {
          procedenciaSalida: 'tup',
          vigencia: opening ? 'transferida' : 'devuelta',
          siguiente: next?.id ?? null,
          ...(receipt
            ? {
                estadoDocumentalAlDevolver: receipt.get('estado'),
                placaDevolucion: asset['placa'] ?? '',
                nombreActivoDevolucion: asset['nombre'] ?? '',
              }
            : {}),
          areaDevolucion: area,
          areaDevolucionNombre: areaRecord.get('nombre') ?? null,
          campusDevolucionId: areaRecord.get('campusId') ?? null,
          uidDevolucion: operator.uid,
          operadorDevolucion: profile['nombre'] ?? null,
          fechaDevolucion: stamp,
          versionDevolucion: version + 1,
          solicitudDevolucion: solicitudId,
        });
      if (target && decision && next) {
        if (!physical && decision.responsivaId)
          tx.create(db.collection('responsivas').doc(decision.responsivaId), {
            activoId: id,
            custodiaId: next.id,
            usuarioId: target.doc.id,
            areaId: area,
            campusId: decision.campusId,
            areaNombre: decision.areaNombre,
            campusNombre: decision.campusNombre,
            fechaEntrega: stamp,
            requiereResponsiva: true,
            estado: 'pendiente',
            version: 1,
            emisionVigenteId: null,
          });
        tx.create(next, {
          ...decision,
          ...target.fields,
          ...(physical ? { requiereResponsiva: false, responsivaId: null } : {}),
          anterior: previous?.id ?? null,
          procedencia: 'tup',
          vigencia: 'vigente',
          nombre: target.nombre,
          areaEntrega: area,
          uidEntrega: operator.uid,
          operadorEntrega: profile['nombre'] ?? null,
          fechaEntrega: stamp,
          versionEntrega: version + 1,
          confirmarDisponibilidad: confirmarDisponibilidad ?? false,
        });
        if (!physical && target.doc.get('conHistorialCustodia') !== true)
          tx.update(target.doc.ref, { conHistorialCustodia: true });
      }
      tx.update(ref, {
        versionEstado: version + 1,
        asignado: opening,
        custodiaId: next?.id ?? null,
        areaDestinoId: target?.fields.areaDestinoId ?? null,
        responsableNombre: target?.nombre ?? null,
      });
      tx.update(areaRecord.ref, { revisionBusquedaActivos: stamp });
      return { id, notify };
    });
    const saved = await result.catch((error: unknown) => {
      // Firestore ALREADY_EXISTS on a create must not replace the original record.
      if (error instanceof Error && 'code' in error && error.code === 6)
        conflict('La entrega ya tiene un registro. Actualice la ficha.');
      throw error;
    });
    if ('notify' in saved) {
      await saved.notify?.();
      return { id };
    }
    return saved;
  },
);
