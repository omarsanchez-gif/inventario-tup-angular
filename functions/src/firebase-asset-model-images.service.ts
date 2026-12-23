import { modelRevision } from './model-page.js';
import { createHash, randomUUID } from 'node:crypto';

import {
  FieldValue,
  Timestamp,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import sharp, { type Metadata } from 'sharp';

import { AdminAssetModelsError } from './admin-asset-models.js';
import {
  assetModelCleanupId,
  assetModelImagePaths,
  type StoredImageDescriptor,
  type PhotoOwner,
} from './asset-model-image-storage.js';
import type {
  AssetModelImageAccess,
  AssetModelImageInput,
  AssetModelImagesService,
} from './asset-model-images.js';
import { canonicalPermissionFromData, type PermissionAction } from './catalog-permissions.js';

import { assignedAreas, validDocumentId } from './inventory-scope.js';
import {
  digest,
  checkNative,
  checkObject,
  assertCut,
  inspectCut,
  type ImageManifest,
} from './photo-integrity.js';

const MAX_PIXELS = 40_000_000;
const MAX_DIMENSION = 10_000;
const SIGNED_URL_DURATION_MS = 5 * 60 * 1000;
const UPLOAD_LEASE_MS = 2 * 60 * 1000;
const RECOVERY_LEASE_MS = 60 * 1000;
const CLEANUP_BATCH_SIZE = 50;
const FORMAT_CONTENT_TYPE: Record<string, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
type StorageBucket = ReturnType<ReturnType<typeof getStorage>['bucket']>;
type OperationState = 'cargando' | 'lista' | 'cancelada' | 'limpiando';

interface CleanupRecord extends StoredImageDescriptor {
  readonly documentId: string;
  readonly nativePath?: string;
  readonly originalPath: string;
  readonly thumbnailPath: string;
}

interface ImageOperation extends CleanupRecord {
  readonly state: OperationState;
  readonly leaseUntil: Timestamp;
  readonly uploadFinished: boolean;
}

export interface AssetModelImagesServiceHooks {
  readonly now?: () => number;
  readonly afterConfirm?: () => Promise<void> | void;
  readonly beforeMarkReady?: () => Promise<void> | void;
  readonly beforeConfirm?: () => Promise<void> | void;
  readonly beforeCancel?: () => Promise<void> | void;
  readonly beforeFinalizeRecovery?: () => Promise<void> | void;
}

function imageState(data: DocumentData | undefined): StoredImageDescriptor | null {
  if (!data) {
    throw new AdminAssetModelsError('asset-model-not-found', 'not-found', 'El Modelo no existe.');
  }
  const image = data['imagen'];
  if (image === null || image === undefined) return null;
  if (!image || typeof image !== 'object' || !validDocumentId(image['version'])) {
    throw new AdminAssetModelsError(
      'asset-model-image-reconciliation-required',
      'failed-precondition',
      'La imagen requiere reconciliación.',
    );
  }
  return {
    version: image['version'],
    nativeGeneration:
      typeof image['nativeGeneration'] === 'string' ? image['nativeGeneration'] : null,
    storageLayout: image['storageLayout'] === 'versioned-v2' ? 'versioned-v2' : 'legacy-v1',
    originalGeneration:
      typeof image['originalGeneration'] === 'string' ? image['originalGeneration'] : null,
    thumbnailGeneration:
      typeof image['thumbnailGeneration'] === 'string' ? image['thumbnailGeneration'] : null,
  };
}

function actualContentType(metadata: Metadata): string | null {
  if (metadata.format === 'heif' && metadata.compression === 'av1') return 'image/avif';
  return metadata.format ? (FORMAT_CONTENT_TYPE[metadata.format] ?? null) : null;
}

export async function processAssetModelImage(input: AssetModelImageInput) {
  if (!input.bytes.length || input.bytes.length > 2 * 1024 * 1024)
    throw new AdminAssetModelsError(
      'asset-model-image-too-large',
      'invalid-argument',
      'Revise el tamaño.',
    );
  let metadata: Metadata;
  try {
    metadata = await sharp(input.bytes, {
      failOn: 'warning',
      limitInputPixels: MAX_PIXELS,
    }).metadata();
  } catch {
    throw new AdminAssetModelsError(
      'asset-model-image-invalid',
      'invalid-argument',
      'La imagen es inválida.',
    );
  }
  const detectedContentType = actualContentType(metadata);
  if (
    detectedContentType !== input.contentType ||
    (metadata.pages ?? 1) > 1 ||
    !metadata.width ||
    !metadata.height ||
    metadata.width > MAX_DIMENSION ||
    metadata.height > MAX_DIMENSION ||
    metadata.width * metadata.height > MAX_PIXELS
  ) {
    throw new AdminAssetModelsError(
      detectedContentType ? 'asset-model-image-invalid' : 'asset-model-image-type-not-allowed',
      'invalid-argument',
      'La imagen es inválida.',
    );
  }
  try {
    const base = () =>
      sharp(input.bytes, { failOn: 'warning', limitInputPixels: MAX_PIXELS }).rotate();
    const [original, thumbnail] = await Promise.all([
      base()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer(),
      base()
        .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 76 })
        .toBuffer(),
    ]);
    if (thumbnail.length > 256 * 1024) throw new Error('Miniatura fuera de límite');
    return { original, thumbnail, width: metadata.width, height: metadata.height };
  } catch {
    throw new AdminAssetModelsError(
      'asset-model-image-invalid',
      'invalid-argument',
      'La imagen es inválida.',
    );
  }
}

export function createAssetModelImagesService(
  db: Firestore,
  bucket: StorageBucket,
  hooks: AssetModelImagesServiceHooks = {},
) {
  return createImageService(db, bucket, hooks, 'modelo');
}

// Backend only. No signed access or client-selected owner class for an individual photograph.
export function createAssetImagesService(
  db: Firestore,
  bucket: StorageBucket,
  hooks: AssetModelImagesServiceHooks = {},
) {
  const { set, remove, reconcile, repair, preserve } = createImageService(
    db,
    bucket,
    hooks,
    'activo',
  );
  return { set, remove, reconcile, repair, preserve };
}
type PhotoService = AssetModelImagesService & {
  reconcile(uid: string, id: string): ReturnType<typeof inspectCut>;
  repair(uid: string, id: string): Promise<void>;
  preserve(
    uid: string,
    id: string,
    source: string,
    input: AssetModelImageInput,
  ): Promise<'preserved' | 'quarantined'>;
};

function createImageService(
  firestore: Firestore,
  bucket: StorageBucket,
  hooks: AssetModelImagesServiceHooks,
  owner: PhotoOwner,
): PhotoService {
  const individual = owner === 'activo';
  const group = individual ? 'activos' : 'modelos_activos';
  const models = firestore.collection(group);
  const cleanups = firestore.collection(group + '_limpiezas');
  const operations = firestore.collection(group + '_operaciones_imagen');
  const idField = individual ? 'activoId' : 'modeloId';
  async function authorize(tx: Transaction, uid: string, id: string, action: PermissionAction) {
    const snapshot = await tx.get(
      firestore.collection('usuarios').where('uid', '==', uid).limit(2),
    );
    const profile = snapshot.size === 1 ? snapshot.docs[0]?.data() : undefined;
    const deny = () =>
      new AdminAssetModelsError('permission-denied', 'permission-denied', 'Acceso denegado.');
    if (
      !validDocumentId(id) ||
      !profile ||
      !canonicalPermissionFromData(profile, individual ? 'activos' : 'modelosActivos', action)
    )
      throw deny();
    if (individual) {
      const item = await tx.get(models.doc(id));
      const area = item.get('areaId');
      if (
        !canonicalPermissionFromData(profile, 'activos', 'ver') ||
        !validDocumentId(area) ||
        (profile['rol'] !== 'admin' && !assignedAreas(profile['areaIds']).includes(area)) ||
        !(await tx.get(firestore.doc('areas/' + area))).exists
      )
        throw deny();
      return firestore.doc('areas/' + area);
    }
    return null;
  }
  const pendingError = () =>
    new AdminAssetModelsError(
      'asset-model-image-reconciliation-required',
      'failed-precondition',
      'La fotografía requiere conciliación.',
    );
  const pathsFor = (
    id: string,
    descriptor: Pick<StoredImageDescriptor, 'version' | 'storageLayout'>,
  ) => assetModelImagePaths(id, descriptor, owner);

  const now = hooks.now ?? Date.now;

  function queueCleanup(
    transaction: Transaction,
    documentId: string,
    descriptor: StoredImageDescriptor,
  ): void {
    const paths = pathsFor(documentId, descriptor);
    transaction.set(cleanups.doc(assetModelCleanupId(documentId, descriptor.version)), {
      [idField]: documentId,
      version: descriptor.version,
      ...(descriptor.nativeGeneration
        ? { nativePath: paths.native, nativeGeneration: descriptor.nativeGeneration }
        : {}),
      originalPath: paths.original,
      thumbnailPath: paths.thumbnail,
      originalGeneration: descriptor.originalGeneration,
      thumbnailGeneration: descriptor.thumbnailGeneration,
      estado: 'pendiente',
      fechaCreacion: FieldValue.serverTimestamp(),
      fechaActualizacion: FieldValue.serverTimestamp(),
    });
  }

  function cleanupRecord(documentId: string, data: DocumentData): CleanupRecord {
    const required = [idField, 'version', 'originalPath', 'thumbnailPath'] as const;
    if (
      required.some((field) => typeof data[field] !== 'string' || !data[field]) ||
      data[idField] !== documentId
    ) {
      throw new AdminAssetModelsError(
        'asset-model-image-reconciliation-required',
        'failed-precondition',
        'La limpieza de imagen requiere reconciliación.',
      );
    }
    const version = data['version'];
    if (!validDocumentId(version)) throw pendingError();
    const storageLayout = (data['originalPath'] as string).includes('/versiones/')
      ? 'versioned-v2'
      : 'legacy-v1';
    const expected = pathsFor(documentId, { version, storageLayout });
    if (
      data['originalPath'] !== expected.original ||
      data['thumbnailPath'] !== expected.thumbnail ||
      (data['nativePath'] !== undefined &&
        (storageLayout !== 'versioned-v2' || data['nativePath'] !== expected.native))
    )
      throw pendingError();
    return {
      documentId,
      nativePath: data['nativePath'] as string | undefined,
      nativeGeneration:
        typeof data['nativeGeneration'] === 'string' ? data['nativeGeneration'] : null,
      version: data['version'] as string,
      storageLayout: (data['originalPath'] as string).includes('/versiones/')
        ? 'versioned-v2'
        : 'legacy-v1',
      originalPath: data['originalPath'] as string,
      thumbnailPath: data['thumbnailPath'] as string,
      originalGeneration:
        typeof data['originalGeneration'] === 'string' ? data['originalGeneration'] : null,
      thumbnailGeneration:
        typeof data['thumbnailGeneration'] === 'string' ? data['thumbnailGeneration'] : null,
    };
  }

  function operationRecord(documentId: string, data: DocumentData): ImageOperation {
    const record = cleanupRecord(documentId, data);
    const state = data['estado'];
    const leaseUntil = data['leaseUntil'];
    if (
      !['cargando', 'lista', 'cancelada', 'limpiando'].includes(state) ||
      !(leaseUntil instanceof Timestamp)
    ) {
      throw new AdminAssetModelsError(
        'asset-model-image-reconciliation-required',
        'failed-precondition',
        'La operación de imagen requiere reconciliación.',
      );
    }
    const uploadFinished =
      typeof data['cargaFinalizada'] === 'boolean' ? data['cargaFinalizada'] : state !== 'cargando';
    return { ...record, state: state as OperationState, leaseUntil, uploadFinished };
  }

  async function canonicalVersion(documentId: string): Promise<string | null> {
    const snapshot = await models.doc(documentId).get();
    if (!snapshot.exists) return null;
    return imageState(snapshot.data())?.version ?? null;
  }

  async function deleteObject(path: string, generation: string | null): Promise<void> {
    if (!generation) {
      if (!(await bucket.file(path).exists())[0]) return;
      throw pendingError();
    }
    await bucket.file(path).delete({
      ignoreNotFound: true,
      ...(generation ? { ifGenerationMatch: generation } : {}),
    });
  }

  async function objectGeneration(path: string, known: string | null): Promise<string | null> {
    if (known) return known;
    const file = bucket.file(path);
    const [exists] = await file.exists();
    if (!exists) return null;
    const [metadata] = await file.getMetadata();
    return typeof metadata.generation === 'string' && metadata.generation
      ? metadata.generation
      : null;
  }

  async function processPendingCleanups(documentId: string): Promise<boolean> {
    const pending = cleanups.where(idField, '==', documentId);
    let remaining = CLEANUP_BATCH_SIZE;
    let snapshot = await pending.limit(remaining).get();
    do {
      for (const document of snapshot.docs) {
        const cleanup = cleanupRecord(documentId, document.data());
        if ((await canonicalVersion(documentId)) === cleanup.version) {
          await document.ref.delete();
          continue;
        }
        await Promise.all([
          ...(cleanup.nativePath
            ? [deleteObject(cleanup.nativePath, cleanup.nativeGeneration ?? null)]
            : []),
          deleteObject(cleanup.originalPath, cleanup.originalGeneration),
          deleteObject(cleanup.thumbnailPath, cleanup.thumbnailGeneration),
        ]);
        await document.ref.delete();
      }
      remaining -= snapshot.size;
      // Una sustitución concurrente puede haber añadido trabajo desde la lectura anterior.
      // Sin cupo, la última consulta solo comprueba si se necesita reconciliación.
      snapshot = await pending.limit(Math.max(1, remaining)).get();
    } while (remaining > 0 && !snapshot.empty);
    return snapshot.empty;
  }

  async function claimRecoverableOperation(
    reference: DocumentReference,
    documentId: string,
  ): Promise<'active' | 'canonical' | 'missing' | ImageOperation> {
    return firestore.runTransaction(async (transaction) => {
      const [operationSnapshot, modelSnapshot] = await Promise.all([
        transaction.get(reference),
        transaction.get(models.doc(documentId)),
      ]);
      const canonical = modelSnapshot.exists ? imageState(modelSnapshot.data())?.version : null;
      if (!operationSnapshot.exists) {
        return canonical === reference.id ? 'canonical' : 'missing';
      }
      const operation = operationRecord(documentId, operationSnapshot.data() ?? {});
      if (canonical === operation.version) {
        transaction.delete(reference);
        return 'canonical';
      }
      const leaseExpired = operation.leaseUntil.toMillis() <= now();
      if (operation.state !== 'cancelada' && !leaseExpired) return 'active';
      transaction.update(reference, {
        estado: 'limpiando',
        leaseUntil: Timestamp.fromMillis(now() + RECOVERY_LEASE_MS),
        fechaActualizacion: FieldValue.serverTimestamp(),
      });
      return { ...operation, state: 'limpiando' };
    });
  }

  async function recoverOperation(
    reference: DocumentReference,
    documentId: string,
  ): Promise<boolean> {
    const claimed = await claimRecoverableOperation(reference, documentId);
    if (claimed === 'canonical') return true;
    if (claimed === 'active' || claimed === 'missing') return false;
    const [nativeGeneration, originalGeneration, thumbnailGeneration] = await Promise.all([
      claimed.nativePath
        ? objectGeneration(claimed.nativePath, claimed.nativeGeneration ?? null)
        : null,
      objectGeneration(claimed.originalPath, claimed.originalGeneration),
      objectGeneration(claimed.thumbnailPath, claimed.thumbnailGeneration),
    ]);
    await Promise.all([
      ...(claimed.nativePath ? [deleteObject(claimed.nativePath, nativeGeneration)] : []),
      deleteObject(claimed.originalPath, originalGeneration),
      deleteObject(claimed.thumbnailPath, thumbnailGeneration),
    ]);
    const cleanupCoveredFinishedWriter =
      claimed.uploadFinished ||
      (originalGeneration !== null &&
        thumbnailGeneration !== null &&
        (!claimed.nativePath || !!nativeGeneration));
    await hooks.beforeFinalizeRecovery?.();
    return firestore.runTransaction(async (transaction) => {
      const [operationSnapshot, modelSnapshot] = await Promise.all([
        transaction.get(reference),
        transaction.get(models.doc(documentId)),
      ]);
      const canonical = modelSnapshot.exists ? imageState(modelSnapshot.data())?.version : null;
      if (!operationSnapshot.exists) return canonical === reference.id;
      const operation = operationRecord(documentId, operationSnapshot.data() ?? {});
      if (canonical === operation.version) {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La versión vigente no puede limpiarse.',
        );
      }
      if (operation.version !== claimed.version) return false;
      if (cleanupCoveredFinishedWriter) {
        transaction.delete(reference);
        return true;
      }
      transaction.update(reference, {
        nativeGeneration: nativeGeneration ?? operation.nativeGeneration ?? null,
        originalGeneration: originalGeneration ?? operation.originalGeneration,
        thumbnailGeneration: thumbnailGeneration ?? operation.thumbnailGeneration,
        estado: 'cancelada',
        leaseUntil: Timestamp.fromMillis(now()),
        fechaActualizacion: FieldValue.serverTimestamp(),
      });
      return false;
    });
  }

  async function recoverAbandonedOperations(documentId: string): Promise<boolean> {
    const snapshot = await operations.where(idField, '==', documentId).limit(50).get();
    let complete = true;
    for (const document of snapshot.docs) {
      if (!(await recoverOperation(document.ref, documentId))) complete = false;
    }
    return (
      complete &&
      (snapshot.size < 50 ||
        (await operations.where(idField, '==', documentId).limit(1).get()).empty)
    );
  }

  async function saveObject(
    path: string,
    bytes: Buffer,
    contentType = 'image/webp',
  ): Promise<string> {
    const file = bucket.file(path);
    await file.save(bytes, {
      resumable: false,
      preconditionOpts: { ifGenerationMatch: 0 },
      validation: 'crc32c',
      metadata: {
        contentType,
        cacheControl: path.endsWith('/native')
          ? 'private,no-store'
          : 'private,max-age=300,no-transform',
      },
    });
    const [metadata] = await file.getMetadata();
    if (typeof metadata.generation !== 'string' || !metadata.generation) {
      throw new Error('Storage no devolvió la generación del objeto.');
    }
    const [stored] = await file.download({ start: 0, end: bytes.length });
    if (!stored.equals(bytes) || (await file.getMetadata())[0].generation !== metadata.generation)
      throw new Error('No se verificó la carga.');
    return metadata.generation;
  }

  async function preflight(requesterUid: string, documentId: string): Promise<void> {
    await firestore.runTransaction(async (transaction) => {
      await authorize(transaction, requesterUid, documentId, 'editar');
      const snapshot = await transaction.get(models.doc(documentId));
      if (!snapshot.exists) {
        throw new AdminAssetModelsError(
          'asset-model-not-found',
          'not-found',
          'El Modelo no existe.',
        );
      }
      imageState(snapshot.data());
    });
  }

  async function recordUploadCompletion(
    reference: DocumentReference,
    documentId: string,
    paths: { native: string; original: string; thumbnail: string },
    generations: {
      nativeGeneration: string | null;
      originalGeneration: string | null;
      thumbnailGeneration: string | null;
    },
    allowReady: boolean,
  ): Promise<boolean> {
    return firestore.runTransaction(async (transaction) => {
      const [operationSnapshot, modelSnapshot] = await Promise.all([
        transaction.get(reference),
        transaction.get(models.doc(documentId)),
      ]);
      const canonical = modelSnapshot.exists ? imageState(modelSnapshot.data())?.version : null;
      if (canonical === reference.id) {
        if (operationSnapshot.exists) transaction.delete(reference);
        return true;
      }
      if (!operationSnapshot.exists) {
        transaction.set(reference, {
          [idField]: documentId,
          version: reference.id,
          nativePath: paths.native,
          originalPath: paths.original,
          thumbnailPath: paths.thumbnail,
          ...generations,
          estado: 'cancelada',
          cargaFinalizada: true,
          leaseUntil: Timestamp.fromMillis(now()),
          fechaCreacion: FieldValue.serverTimestamp(),
          fechaActualizacion: FieldValue.serverTimestamp(),
        });
        return false;
      }
      const operation = operationRecord(documentId, operationSnapshot.data() ?? {});
      const ready =
        allowReady && operation.state === 'cargando' && operation.leaseUntil.toMillis() > now();
      transaction.update(reference, {
        ...generations,
        estado: ready ? 'lista' : 'cancelada',
        cargaFinalizada: true,
        leaseUntil: ready ? operation.leaseUntil : Timestamp.fromMillis(now()),
        fechaActualizacion: FieldValue.serverTimestamp(),
      });
      return ready;
    });
  }

  async function markCanceled(
    reference: DocumentReference,
    documentId: string,
    paths: { native: string; original: string; thumbnail: string },
    generations: {
      nativeGeneration: string | null;
      originalGeneration: string | null;
      thumbnailGeneration: string | null;
    },
  ): Promise<void> {
    await hooks.beforeCancel?.();
    await firestore.runTransaction(async (transaction) => {
      const [snapshot, modelSnapshot] = await Promise.all([
        transaction.get(reference),
        transaction.get(models.doc(documentId)),
      ]);
      const canonical = modelSnapshot.exists ? imageState(modelSnapshot.data())?.version : null;
      if (canonical === reference.id) {
        if (snapshot.exists) transaction.delete(reference);
        return;
      }
      if (!snapshot.exists) {
        transaction.set(reference, {
          [idField]: documentId,
          version: reference.id,
          nativePath: paths.native,
          originalPath: paths.original,
          thumbnailPath: paths.thumbnail,
          ...generations,
          estado: 'cancelada',
          cargaFinalizada: true,
          leaseUntil: Timestamp.fromMillis(now()),
          fechaCreacion: FieldValue.serverTimestamp(),
          fechaActualizacion: FieldValue.serverTimestamp(),
        });
        return;
      }
      const operation = operationRecord(documentId, snapshot.data() ?? {});
      transaction.update(reference, {
        nativeGeneration: generations.nativeGeneration ?? operation.nativeGeneration ?? null,
        originalGeneration: generations.originalGeneration ?? operation.originalGeneration,
        thumbnailGeneration: generations.thumbnailGeneration ?? operation.thumbnailGeneration,
        estado: 'cancelada',
        cargaFinalizada: true,
        leaseUntil: Timestamp.fromMillis(now()),
        fechaActualizacion: FieldValue.serverTimestamp(),
      });
    });
  }

  async function cancelAndRecover(
    reference: DocumentReference,
    documentId: string,
    paths: { native: string; original: string; thumbnail: string },
    generations: {
      nativeGeneration: string | null;
      originalGeneration: string | null;
      thumbnailGeneration: string | null;
    },
  ): Promise<boolean> {
    try {
      await markCanceled(reference, documentId, paths, generations);
      return await recoverOperation(reference, documentId);
    } catch {
      return false;
    }
  }

  const service: PhotoService = {
    // Secondary source takes are immutable and never participate in the public selector.
    async preserve(uid, id, source, input) {
      await preflight(uid, id);
      if (!validDocumentId(source) || !input.bytes.length || input.bytes.length > 2 * 1024 * 1024)
        throw pendingError();
      const token = createHash('sha256')
        .update(JSON.stringify([owner, id, source]))
        .digest('hex');
      const hash = digest(input.bytes);
      const doc = models.doc(id).collection('fuentes_foto').doc(token);
      const path = 'fuentes-foto/' + token + '/native';
      const record = {
        owner,
        ownerId: id,
        sourceRef: source,
        hash,
        size: input.bytes.length,
        version: token,
      };
      const reserve = await firestore.runTransaction(async (tx) => {
        await authorize(tx, uid, id, 'editar');
        const old = await tx.get(doc);
        if (old.exists && old.get('hash') !== hash) throw pendingError();
        if (!old.exists) tx.create(doc, { ...record, status: 'pending' });
        return old.get('generation');
      });
      let status: 'quarantined' | 'preserved' = 'preserved';
      let shape: object = {};
      try {
        const { width, height } = await processAssetModelImage(input);
        shape = { width, height, nativeType: input.contentType };
      } catch (error) {
        if (!(error instanceof AdminAssetModelsError)) throw error;
        status = 'quarantined';
      }
      const file = bucket.file(path);
      if (!reserve && !(await file.exists())[0]) {
        await saveObject(path, input.bytes, 'application/octet-stream');
      }
      const [meta] = await file.getMetadata();
      const generation = meta.generation;
      if (typeof generation !== 'string' || !generation || (reserve && generation !== reserve))
        throw pendingError();
      await checkObject(bucket, path, generation, input.bytes.length, hash);
      await firestore.runTransaction(async (tx) => {
        await authorize(tx, uid, id, 'editar');
        const current = await tx.get(doc);
        if (
          current.get('hash') !== hash ||
          (current.get('generation') && current.get('generation') !== generation)
        )
          throw pendingError();
        if (!current.get('generation'))
          tx.update(doc, { ...shape, generation, status, fecha: FieldValue.serverTimestamp() });
        else if (current.get('status') !== status) throw pendingError();
      });
      return status;
    },
    async reconcile(uid, id) {
      await preflight(uid, id);
      const recovered = await recoverAbandonedOperations(id);
      const drained = await processPendingCleanups(id);
      const ref = models.doc(id);
      const snap = await ref.get();
      const descriptor = imageState(snap.data());
      const [objects] = await bucket.getFiles({
        prefix: (individual ? 'activos/' : 'modelos-activos/') + id + '/',
      });
      const report = await inspectCut(
        bucket,
        owner,
        id,
        descriptor ? (snap.get('imagen') as ImageManifest) : null,
        objects.map((file) => file.name),
      );
      const stable = await firestore.runTransaction(async (tx) => {
        await authorize(tx, uid, id, 'editar');
        const current = await tx.get(ref);
        return current.updateTime?.isEqual(snap.updateTime!) === true;
      });
      if (!stable || !recovered || !drained) throw pendingError();
      return report;
    },
    async repair(uid, id) {
      await preflight(uid, id);
      const snap = await models.doc(id).get();
      const manifest = snap.get('imagen') as ImageManifest;
      assertCut(manifest, owner, id);
      const state = await service.reconcile(uid, id);
      if (state.version !== manifest.version) throw pendingError();
      if (!state.damaged.length) return;
      const bytes = await checkNative(bucket, manifest);
      await service.set(uid, id, {
        bytes,
        fileName: 'private',
        contentType: manifest.nativeType,
        sourceRef: manifest.sourceRef,
        expectedVersion: manifest.version,
      });
    },
    async set(requesterUid, documentId, input) {
      await preflight(requesterUid, documentId);
      await recoverAbandonedOperations(documentId);
      if (input.sourceRef !== undefined && !validDocumentId(input.sourceRef)) throw pendingError();
      const processed = await processAssetModelImage(input);
      const version = randomUUID();
      const hash = digest(input.bytes);
      const ref = models.doc(documentId);
      const receipt = input.operationId
        ? ref.collection('operaciones_foto').doc(
            createHash('sha256')
              .update(JSON.stringify([requesterUid, input.operationId]))
              .digest('hex'),
          )
        : null;
      const checkReceipt = (value: DocumentData | undefined) => {
        if (value && (value['hash'] !== hash || value['source'] !== (input.sourceRef ?? null)))
          throw pendingError();
        return !!value;
      };
      if (receipt && checkReceipt((await receipt.get()).data())) {
        if (!(await processPendingCleanups(documentId))) throw pendingError();
        return;
      }
      const descriptorBase: StoredImageDescriptor = {
        version,
        storageLayout: 'versioned-v2',
        originalGeneration: null,
        thumbnailGeneration: null,
      };
      const paths = pathsFor(documentId, descriptorBase);
      const operationReference = operations.doc(version);
      await operationReference.create({
        [idField]: documentId,
        version,
        nativePath: paths.native,
        nativeGeneration: null,
        originalPath: paths.original,
        thumbnailPath: paths.thumbnail,
        originalGeneration: null,
        thumbnailGeneration: null,
        estado: 'cargando',
        cargaFinalizada: false,
        leaseUntil: Timestamp.fromMillis(now() + UPLOAD_LEASE_MS),
        fechaCreacion: FieldValue.serverTimestamp(),
        fechaActualizacion: FieldValue.serverTimestamp(),
      });

      const uploads = await Promise.allSettled([
        saveObject(paths.original, processed.original),
        saveObject(paths.thumbnail, processed.thumbnail),
        saveObject(paths.native, input.bytes, input.contentType),
      ]);
      const generations = {
        nativeGeneration: uploads[2].status === 'fulfilled' ? uploads[2].value : null,
        originalGeneration: uploads[0].status === 'fulfilled' ? uploads[0].value : null,
        thumbnailGeneration: uploads[1].status === 'fulfilled' ? uploads[1].value : null,
      };
      if (uploads.some((upload) => upload.status === 'rejected')) {
        await recordUploadCompletion(
          operationReference,
          documentId,
          paths,
          generations,
          false,
        ).catch(() => false);
        const recovered = await cancelAndRecover(
          operationReference,
          documentId,
          paths,
          generations,
        );
        if (!recovered) {
          throw new AdminAssetModelsError(
            'asset-model-image-reconciliation-required',
            'failed-precondition',
            'La carga incompleta requiere reconciliación.',
          );
        }
        throw new AdminAssetModelsError(
          'asset-model-image-upload-failed',
          'unavailable',
          'No fue posible guardar la imagen.',
        );
      }

      try {
        await hooks.beforeMarkReady?.();
        const ready = await recordUploadCompletion(
          operationReference,
          documentId,
          paths,
          generations,
          true,
        );
        if (!ready) {
          throw new AdminAssetModelsError(
            'asset-model-image-reconciliation-required',
            'failed-precondition',
            'La operación de imagen venció y requiere reconciliación.',
          );
        }

        await hooks.beforeConfirm?.();
        // An expired writer or a replaced generation cannot become the active manifest.
        await Promise.all(
          (['native', 'original', 'thumbnail'] as const).map(async (variant) => {
            const [meta] = await bucket.file(paths[variant]).getMetadata();
            if (meta.generation !== generations[`${variant}Generation`]) throw pendingError();
          }),
        );
        const published = await firestore.runTransaction(async (transaction) => {
          const area = await authorize(transaction, requesterUid, documentId, 'editar');
          if (receipt && checkReceipt((await transaction.get(receipt)).data())) return false;
          const [modelSnapshot, operationSnapshot] = await Promise.all([
            transaction.get(models.doc(documentId)),
            transaction.get(operationReference),
          ]);
          if (!modelSnapshot.exists) {
            throw new AdminAssetModelsError(
              'asset-model-not-found',
              'not-found',
              'El Modelo no existe.',
            );
          }
          if (!operationSnapshot.exists) {
            throw new AdminAssetModelsError(
              'asset-model-image-reconciliation-required',
              'failed-precondition',
              'La operación de imagen ya no está vigente.',
            );
          }
          const operation = operationRecord(documentId, operationSnapshot.data() ?? {});
          if (operation.state !== 'lista' || operation.leaseUntil.toMillis() <= now()) {
            throw new AdminAssetModelsError(
              'asset-model-image-reconciliation-required',
              'failed-precondition',
              'La operación de imagen ya no puede publicarse.',
            );
          }
          const previous = imageState(modelSnapshot.data());
          if (input.expectedVersion !== undefined && previous?.version !== input.expectedVersion)
            throw pendingError();
          if (
            operation.version !== version ||
            operation.nativeGeneration !== generations.nativeGeneration ||
            operation.originalGeneration !== generations.originalGeneration ||
            operation.thumbnailGeneration !== generations.thumbnailGeneration
          )
            throw pendingError();
          if (previous) queueCleanup(transaction, documentId, previous);
          if (area)
            transaction.update(area, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
          else
            transaction.set(
              firestore.doc(modelRevision),
              { revisionImagenes: FieldValue.serverTimestamp() },
              { merge: true },
            );
          if (receipt)
            transaction.create(receipt, {
              hash,
              source: input.sourceRef ?? null,
              version,
              fecha: FieldValue.serverTimestamp(),
            });
          transaction.update(models.doc(documentId), {
            imagen: {
              contentType: 'image/webp',
              owner,
              ownerId: documentId,
              sourceRef: input.sourceRef ?? version,
              transform: 'webp-1',
              status: 'ready',
              nativeGeneration: generations.nativeGeneration,
              nativeSha256: hash,
              nativeSize: input.bytes.length,
              nativeType: input.contentType,
              width: processed.width,
              height: processed.height,
              thumbnailSha256: digest(processed.thumbnail),
              originalSize: processed.original.length,
              thumbnailSize: processed.thumbnail.length,
              sha256: createHash('sha256').update(processed.original).digest('hex'),
              version,
              storageLayout: 'versioned-v2',
              originalGeneration: generations.originalGeneration,
              thumbnailGeneration: generations.thumbnailGeneration,
              fechaActualizacion: FieldValue.serverTimestamp(),
            },
            fechaActualizacion: FieldValue.serverTimestamp(),
          });
          transaction.delete(operationReference);
          return true;
        });
        if (
          !published &&
          !(await cancelAndRecover(operationReference, documentId, paths, generations))
        )
          throw pendingError();
      } catch (error) {
        const recovered = await cancelAndRecover(
          operationReference,
          documentId,
          paths,
          generations,
        );
        if (!recovered) {
          throw new AdminAssetModelsError(
            'asset-model-image-reconciliation-required',
            'failed-precondition',
            'La imagen no confirmada requiere reconciliación.',
          );
        }
        throw error;
      }

      try {
        await hooks.afterConfirm?.();
        if (!(await processPendingCleanups(documentId))) {
          throw new Error('La limpieza anterior permanece pendiente.');
        }
      } catch {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La imagen se guardó, pero la limpieza anterior debe reintentarse.',
        );
      }
    },

    async remove(requesterUid, documentId) {
      await preflight(requesterUid, documentId);
      if (!(await recoverAbandonedOperations(documentId))) {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La limpieza de imagen todavía requiere reconciliación.',
        );
      }
      await firestore.runTransaction(async (transaction) => {
        const area = await authorize(transaction, requesterUid, documentId, 'editar');
        const reference = models.doc(documentId);
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists) {
          throw new AdminAssetModelsError(
            'asset-model-not-found',
            'not-found',
            'El Modelo no existe.',
          );
        }
        const previous = imageState(snapshot.data());
        if (previous) {
          queueCleanup(transaction, documentId, previous);
          if (area)
            transaction.update(area, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
          else
            transaction.set(
              firestore.doc(modelRevision),
              { revisionImagenes: FieldValue.serverTimestamp() },
              { merge: true },
            );
          transaction.update(reference, {
            imagen: null,
            fechaActualizacion: FieldValue.serverTimestamp(),
          });
        }
      });
      try {
        if (!(await processPendingCleanups(documentId))) {
          throw new Error('La limpieza anterior permanece pendiente.');
        }
        if (!(await recoverAbandonedOperations(documentId))) {
          throw new Error('La reconciliación permanece pendiente.');
        }
      } catch {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La limpieza de imagen debe reintentarse.',
        );
      }
    },

    async access(requesterUid, documentId, variant): Promise<AssetModelImageAccess> {
      const descriptor = await firestore.runTransaction(async (transaction) => {
        await authorize(transaction, requesterUid, documentId, 'ver');
        const snapshot = await transaction.get(models.doc(documentId));
        if (!snapshot.exists) {
          throw new AdminAssetModelsError(
            'asset-model-not-found',
            'not-found',
            'El Modelo no existe.',
          );
        }
        const image = imageState(snapshot.data());
        if (!image) {
          throw new AdminAssetModelsError(
            'asset-model-image-required',
            'failed-precondition',
            'El Modelo no tiene imagen.',
          );
        }
        if (!(snapshot.data()?.['imagen']?.['fechaActualizacion'] instanceof Timestamp)) {
          throw new AdminAssetModelsError(
            'asset-model-image-reconciliation-required',
            'failed-precondition',
            'La imagen requiere reconciliación.',
          );
        }
        return image;
      });
      const expires = new Date(now() + SIGNED_URL_DURATION_MS);
      const paths = pathsFor(documentId, descriptor);
      try {
        const [thumbnailUrl, originalUrl] = await Promise.all([
          variant === 'thumbnail' || variant === 'both'
            ? bucket
                .file(paths.thumbnail)
                .getSignedUrl({ action: 'read', expires, version: 'v4' })
                .then(([url]) => url)
            : Promise.resolve(null),
          variant === 'original' || variant === 'both'
            ? bucket
                .file(paths.original)
                .getSignedUrl({ action: 'read', expires, version: 'v4' })
                .then(([url]) => url)
            : Promise.resolve(null),
        ]);
        return {
          thumbnailUrl,
          originalUrl,
          expiresAt: expires.toISOString(),
          version: descriptor.version,
        };
      } catch {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La imagen requiere reconciliación.',
        );
      }
    },

    async cleanupDeleted(documentId) {
      try {
        const operationsComplete = await recoverAbandonedOperations(documentId);
        const cleanupsComplete = await processPendingCleanups(documentId);
        const [pendingOperations, pendingCleanups] = await Promise.all([
          operations.where(idField, '==', documentId).limit(1).get(),
          cleanups.where(idField, '==', documentId).limit(1).get(),
        ]);
        if (
          !operationsComplete ||
          !cleanupsComplete ||
          !pendingOperations.empty ||
          !pendingCleanups.empty
        ) {
          throw new Error('La reconciliación permanece pendiente.');
        }
      } catch {
        throw new AdminAssetModelsError(
          'asset-model-image-reconciliation-required',
          'failed-precondition',
          'La limpieza del Modelo debe reintentarse.',
        );
      }
    },
  };
  return service;
}
