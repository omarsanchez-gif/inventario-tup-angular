import { createHash } from 'node:crypto';

import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  createAssetModelImagesService,
  createAssetImagesService,
  processAssetModelImage,
} from './firebase-asset-model-images.service.js';
import { createAdminAssetModelsRepository } from './firestore-asset-models.repository.js';

const emulatorHost = process.env['FIRESTORE_EMULATOR_HOST'];
const projectId = 'demo-inventario-tup';
const emulatorSuite = emulatorHost ? describe : describe.skip;

interface StoredObject {
  readonly bytes: Buffer;
  readonly generation: string;
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

class FakeBucket {
  failNextNativeSave = false;
  offline = false;
  async getFiles({ prefix }: { prefix: string }) {
    return [
      [...this.objects.keys()].filter((name) => name.startsWith(prefix)).map((name) => ({ name })),
    ];
  }
  readonly objects = new Map<string, StoredObject>();
  failNextDelete = false;
  failDeletes = false;
  failNextOriginalSave = false;
  failNextThumbnailSave = false;
  blockDeletes = false;
  deleteStarted = deferred();
  deleteRelease = deferred();
  holdSaves = false;
  saveStarted = 0;
  saveRelease = deferred();
  private generation = 0;

  file(path: string) {
    return {
      download: async () => {
        const obj = this.objects.get(path);
        if (!obj) throw Object.assign(new Error('missing object'), { code: 404 });
        return [obj.bytes];
      },
      save: async (bytes: Buffer) => {
        if (this.offline) throw new Error('offline');
        if (this.failNextNativeSave && path.endsWith('/native')) {
          this.failNextNativeSave = false;
          throw new Error('injected native failure');
        }
        if (this.failNextOriginalSave && path.endsWith('/original.webp')) {
          this.failNextOriginalSave = false;
          throw new Error('injected save failure');
        }
        if (this.failNextThumbnailSave && path.endsWith('/thumbnail.webp')) {
          this.failNextThumbnailSave = false;
          throw new Error('injected save failure');
        }
        if (this.holdSaves) {
          this.saveStarted += 1;
          await this.saveRelease.promise;
        }
        this.generation += 1;
        this.objects.set(path, { bytes, generation: String(this.generation) });
      },
      getMetadata: async () => {
        const object = this.objects.get(path);
        if (!object) throw Object.assign(new Error('missing object'), { code: 404 });
        return [{ generation: object.generation }];
      },
      exists: async () => [this.objects.has(path)],
      delete: async (options: { ignoreNotFound?: boolean; ifGenerationMatch?: string }) => {
        if (this.blockDeletes) {
          this.deleteStarted.resolve();
          await this.deleteRelease.promise;
        }
        if (this.failNextDelete) {
          this.failNextDelete = false;
          throw new Error('injected delete failure');
        }
        if (this.failDeletes) throw new Error('injected persistent delete failure');
        const object = this.objects.get(path);
        if (!object) {
          if (options.ignoreNotFound) return;
          throw new Error('missing object');
        }
        if (options.ifGenerationMatch && options.ifGenerationMatch !== object.generation) {
          throw new Error('generation mismatch');
        }
        this.objects.delete(path);
      },
      getSignedUrl: async () => [`https://signed.example/${encodeURIComponent(path)}`],
    };
  }
}

emulatorSuite('asset model image concurrency and recovery', () => {
  const app =
    getApps().find((candidate) => candidate.name === 'asset-model-images-emulator-test') ??
    initializeApp({ projectId }, 'asset-model-images-emulator-test');
  const firestore = getFirestore(app);
  const adminUid = 'image-admin';
  const documentId = 'model-with-image';
  let bucket: FakeBucket;
  let service: ReturnType<typeof createAssetModelImagesService>;
  let source: Buffer;

  async function clearFirestore(): Promise<void> {
    await fetch(
      `http://${emulatorHost}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
      { method: 'DELETE' },
    );
  }

  beforeAll(async () => {
    source = await sharp({
      create: { width: 48, height: 32, channels: 3, background: '#123456' },
    })
      .png()
      .toBuffer();
  });

  beforeEach(async () => {
    await clearFirestore();
    await firestore.collection('usuarios').doc('admin').set({
      uid: adminUid,
      nombre: 'Admin de imágenes',
      correo: 'images@tecplayacar.edu.mx',
      rol: 'admin',
      activo: true,
    });
    await firestore.collection('modelos_activos').doc(documentId).set({
      nombre: 'Modelo de prueba',
      nombreNormalizado: 'modelo de prueba',
      categoriaId: 'category',
      fabricanteId: 'manufacturer',
      modeloNo: null,
      modeloNoNormalizado: null,
      notas: null,
      activo: true,
      imagen: null,
      fechaCreacion: Timestamp.now(),
      fechaActualizacion: Timestamp.now(),
    });
    const key = createHash('sha256')
      .update(JSON.stringify(['manufacturer', 'nombre', 'modelo de prueba']), 'utf8')
      .digest('hex');
    await firestore.collection('modelos_activos_claves').doc(key).set({
      modeloId: documentId,
      fabricanteId: 'manufacturer',
      tipo: 'nombre',
      valorNormalizado: 'modelo de prueba',
    });
    bucket = new FakeBucket();
    service = createAssetModelImagesService(firestore, bucket as never);
  });

  afterAll(async () => {
    await clearFirestore();
    await deleteApp(app);
  });

  const input = () => ({ fileName: 'fixture.png', contentType: 'image/png', bytes: source });

  async function replacement(background: string) {
    const bytes = await sharp({ create: { width: 400, height: 300, channels: 3, background } })
      .png()
      .toBuffer();
    return { ...input(), bytes };
  }

  async function expectCommittedPair(candidates: ReturnType<typeof input>[]) {
    const image = (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.[
      'imagen'
    ];
    expect(image?.['storageLayout']).toBe('versioned-v2');
    const prefix = `modelos-activos/${documentId}/versiones/${image?.['version']}/`;
    expect([...bucket.objects.keys()].sort()).toEqual([
      `${prefix}native`,
      `${prefix}original.webp`,
      `${prefix}thumbnail.webp`,
    ]);
    const native = bucket.objects.get(`${prefix}native`)!;
    const original = bucket.objects.get(`${prefix}original.webp`)!;
    const thumbnail = bucket.objects.get(`${prefix}thumbnail.webp`)!;
    expect(image).toMatchObject({
      contentType: 'image/webp',
      nativeGeneration: native.generation,
      nativeSize: native.bytes.length,
      nativeSha256: createHash('sha256').update(native.bytes).digest('hex'),
      thumbnailSha256: createHash('sha256').update(thumbnail.bytes).digest('hex'),
      owner: 'modelo',
      ownerId: documentId,
      status: 'ready',
      transform: 'webp-1',
      originalGeneration: original.generation,
      thumbnailGeneration: thumbnail.generation,
      originalSize: original.bytes.length,
      thumbnailSize: thumbnail.bytes.length,
      sha256: createHash('sha256').update(original.bytes).digest('hex'),
    });
    const pairs = await Promise.all(candidates.map(processAssetModelImage));
    const match = candidates.findIndex((x) => x.bytes.equals(native.bytes));
    expect(match).toBeGreaterThanOrEqual(0);
    expect(pairs[match]).toMatchObject({ original: original.bytes, thumbnail: thumbnail.bytes });
    console.info(
      'CAL-001 pair',
      JSON.stringify({
        version: image.version,
        generations: [native.generation, original.generation, thumbnail.generation],
        sha: native.bytes.length ? image.nativeSha256 : null,
        objects: bucket.objects.size,
      }),
    );
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
  }

  it('MOD-036 keeps original, thumbnail and metadata on one committed version during concurrent replacements', async () => {
    const candidates = [input(), await replacement('#abcdef')];
    await Promise.all(candidates.map((candidate) => service.set(adminUid, documentId, candidate)));
    await expectCommittedPair(candidates);
  });

  it('MOD-036 drains cleanups queued after the first snapshot while other deletions are in flight', async () => {
    await service.set(adminUid, documentId, input());
    bucket.blockDeletes = true;
    async function publishUntilDelete(candidate: ReturnType<typeof input>) {
      bucket.deleteStarted = deferred();
      bucket.deleteRelease = deferred();
      const done = service.set(adminUid, documentId, candidate);
      await Promise.race([bucket.deleteStarted.promise, done]);
      return { done, release: bucket.deleteRelease.resolve };
    }

    const first = await publishUntilDelete(await replacement('#aa1122'));
    const second = await publishUntilDelete(await replacement('#33bb44'));
    const latest = await replacement('#5566cc');
    const third = await publishUntilDelete(latest);
    bucket.blockDeletes = false;
    try {
      expect(bucket.objects.size).toBe(12);
      expect((await firestore.collection('modelos_activos_limpiezas').get()).size).toBe(3);
      first.release();
      await first.done;
      await expectCommittedPair([latest]);
    } finally {
      second.release();
      third.release();
      await Promise.all([second.done, third.done]);
    }
    await expectCommittedPair([latest]);
  });

  it('MOD-037 does not let a delayed removal delete a later version', async () => {
    await service.set(adminUid, documentId, input());
    bucket.blockDeletes = true;
    const removal = service.remove(adminUid, documentId);
    await bucket.deleteStarted.promise;
    const replacement = service.set(adminUid, documentId, input());
    bucket.blockDeletes = false;
    bucket.deleteRelease.resolve();
    await Promise.all([removal, replacement]);

    const image = (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.[
      'imagen'
    ];
    const prefix = `modelos-activos/${documentId}/versiones/${image?.['version']}/`;
    expect(bucket.objects.has(`${prefix}original.webp`)).toBe(true);
    expect(bucket.objects.has(`${prefix}thumbnail.webp`)).toBe(true);
  });

  it('MOD-038 retries a pending cleanup when metadata is already null', async () => {
    await service.set(adminUid, documentId, input());
    bucket.failNextDelete = true;
    await expect(service.remove(adminUid, documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(
      (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.['imagen'],
    ).toBeNull();
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(false);

    await service.remove(adminUid, documentId);
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
    expect(bucket.objects.size).toBe(0);
  });

  it('MOD-063 never reports success while more than one cleanup batch remains pending', async () => {
    await service.set(adminUid, documentId, input());
    bucket.failDeletes = true;
    for (let replacement = 0; replacement < 51; replacement += 1) {
      await expect(service.set(adminUid, documentId, input())).rejects.toMatchObject({
        functionalCode: 'asset-model-image-reconciliation-required',
      });
    }
    expect((await firestore.collection('modelos_activos_limpiezas').get()).size).toBe(51);

    bucket.failDeletes = false;
    await expect(service.set(adminUid, documentId, input())).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect((await firestore.collection('modelos_activos_limpiezas').get()).size).toBe(2);
    const currentImage = (
      await firestore.collection('modelos_activos').doc(documentId).get()
    ).data()?.['imagen'];
    const currentPrefix = `modelos-activos/${documentId}/versiones/${currentImage?.['version']}/`;
    expect(bucket.objects.has(`${currentPrefix}original.webp`)).toBe(true);
    expect(bucket.objects.has(`${currentPrefix}thumbnail.webp`)).toBe(true);

    await service.remove(adminUid, documentId);
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
    expect(bucket.objects.size).toBe(0);
    expect(
      (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.['imagen'],
    ).toBeNull();
  }, 30_000);

  it('MOD-039 compensates a partial object write without confirming metadata', async () => {
    bucket.failNextThumbnailSave = true;
    await expect(service.set(adminUid, documentId, input())).rejects.toMatchObject({
      functionalCode: 'asset-model-image-upload-failed',
    });

    expect(
      (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.['imagen'],
    ).toBeNull();
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
  });

  it('MOD-040 resumes image cleanup after the model document was already deleted', async () => {
    await service.set(adminUid, documentId, input());
    const repository = createAdminAssetModelsRepository(firestore);
    bucket.failNextDelete = true;
    const deletion = await repository.delete(adminUid, documentId);
    await expect(service.cleanupDeleted(documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(deletion.cleanupRequired).toBe(true);
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(false);

    const retry = await repository.delete(adminUid, documentId);
    expect(retry.cleanupRequired).toBe(true);
    await service.cleanupDeleted(documentId);
    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
  });

  it('MOD-047 deletes a model with null metadata while its older cleanup is pending', async () => {
    await service.set(adminUid, documentId, input());
    bucket.failNextDelete = true;
    await expect(service.remove(adminUid, documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    await bucket
      .file(`modelos-activos/${documentId}/versiones/unrelated/original.webp`)
      .save(Buffer.from('unrelated'));

    const repository = createAdminAssetModelsRepository(firestore);
    await expect(repository.delete(adminUid, documentId)).resolves.toEqual({
      cleanupRequired: true,
    });
    await service.cleanupDeleted(documentId);

    expect((await firestore.collection('modelos_activos_limpiezas').get()).empty).toBe(true);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
    expect(
      bucket.objects.has(`modelos-activos/${documentId}/versiones/unrelated/original.webp`),
    ).toBe(true);
  });

  it('MOD-048 recovers both objects when confirmation and immediate cancellation persistence fail', async () => {
    const failing = createAssetModelImagesService(firestore, bucket as never, {
      beforeConfirm: () => {
        throw new Error('injected Firestore confirmation failure');
      },
      beforeCancel: () => {
        throw new Error('injected Firestore compensation failure');
      },
    });
    await expect(failing.set(adminUid, documentId, input())).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(bucket.objects.size).toBe(3);
    const operation = (await firestore.collection('modelos_activos_operaciones_imagen').get())
      .docs[0];
    expect(operation?.data()['estado']).toBe('lista');
    await operation?.ref.update({ leaseUntil: Timestamp.fromMillis(Date.now() - 1) });

    service = createAssetModelImagesService(firestore, bucket as never);
    await service.remove(adminUid, documentId);

    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
    expect(
      (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.['imagen'],
    ).toBeNull();
  });

  it.each(['native', 'original', 'thumbnail'] as const)(
    'MOD-048 compensates an individual %s variant failure',
    async (variant) => {
      if (variant === 'native') bucket.failNextNativeSave = true;
      else if (variant === 'original') bucket.failNextOriginalSave = true;
      else bucket.failNextThumbnailSave = true;

      await expect(service.set(adminUid, documentId, input())).rejects.toMatchObject({
        functionalCode: 'asset-model-image-upload-failed',
      });

      expect(bucket.objects.size).toBe(0);
      expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
        true,
      );
    },
  );

  it('MOD-048 never cleans a still-leased upload and recovery is idempotent', async () => {
    const markReady = deferred();
    const uploading = createAssetModelImagesService(firestore, bucket as never, {
      beforeMarkReady: () => markReady.promise,
    });
    const upload = uploading.set(adminUid, documentId, input());
    await expect.poll(async () => bucket.objects.size).toBe(3);

    await expect(service.cleanupDeleted(documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(bucket.objects.size).toBe(3);
    markReady.resolve();
    await upload;

    await service.remove(adminUid, documentId);
    await service.remove(adminUid, documentId);
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
  });

  it('MOD-050 retains recovery evidence until delayed Storage writes finish', async () => {
    let clock = Date.now();
    bucket.holdSaves = true;
    const uploading = createAssetModelImagesService(firestore, bucket as never, {
      now: () => clock,
      beforeCancel: () => {
        throw new Error('retain operation for explicit retry');
      },
    });
    const upload = uploading.set(adminUid, documentId, input());
    await expect.poll(() => bucket.saveStarted).toBe(3);

    clock += 3 * 60 * 1000;
    await expect(uploading.remove(adminUid, documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    const retainedOperation = (
      await firestore.collection('modelos_activos_operaciones_imagen').get()
    ).docs[0];
    expect(retainedOperation?.data()).toMatchObject({
      estado: 'cancelada',
      cargaFinalizada: false,
    });
    expect(bucket.objects.size).toBe(0);

    bucket.saveRelease.resolve();
    await expect(upload).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(bucket.objects.size).toBe(3);
    expect((await retainedOperation?.ref.get())?.data()).toMatchObject({
      estado: 'cancelada',
      cargaFinalizada: true,
    });
    await uploading.remove(adminUid, documentId);

    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
    expect(
      (await firestore.collection('modelos_activos').doc(documentId).get()).data()?.['imagen'],
    ).toBeNull();
  });

  it('MOD-051 reports reconciliation while an unfinished upload still holds its lease', async () => {
    bucket.holdSaves = true;
    const upload = service.set(adminUid, documentId, input());
    await expect.poll(() => bucket.saveStarted).toBe(3);

    await expect(service.remove(adminUid, documentId)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).size).toBe(1);

    bucket.saveRelease.resolve();
    await upload;
    await service.remove(adminUid, documentId);
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
  });

  it('MOD-052 does not close a recovery round with an acknowledgement observed after deletion', async () => {
    let clock = Date.now();
    bucket.holdSaves = true;
    const finalizeStarted = deferred();
    const finalizeRelease = deferred();
    const uploading = createAssetModelImagesService(firestore, bucket as never, {
      now: () => clock,
      beforeCancel: () => {
        throw new Error('retain writer acknowledgement for explicit recovery');
      },
    });
    const recovering = createAssetModelImagesService(firestore, bucket as never, {
      now: () => clock,
      beforeFinalizeRecovery: async () => {
        finalizeStarted.resolve();
        await finalizeRelease.promise;
      },
    });
    const upload = uploading.set(adminUid, documentId, input());
    await expect.poll(() => bucket.saveStarted).toBe(3);

    clock += 3 * 60 * 1000;
    const firstRecovery = recovering.remove(adminUid, documentId);
    await finalizeStarted.promise;
    bucket.saveRelease.resolve();
    await expect(upload).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(bucket.objects.size).toBe(3);

    finalizeRelease.resolve();
    await expect(firstRecovery).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    const retained = (await firestore.collection('modelos_activos_operaciones_imagen').get())
      .docs[0];
    expect(retained?.data()).toMatchObject({
      estado: 'cancelada',
      cargaFinalizada: true,
      originalGeneration: expect.any(String),
      thumbnailGeneration: expect.any(String),
    });
    expect(bucket.objects.size).toBe(3);

    await recovering.remove(adminUid, documentId);
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
  });

  it('MOD-053 recovers an absent writer from both authoritative Storage generations', async () => {
    let clock = Date.now();
    const abandoned = createAssetModelImagesService(firestore, bucket as never, {
      now: () => clock,
      beforeMarkReady: () => {
        throw new Error('Firestore unavailable before acknowledgement');
      },
      beforeCancel: () => {
        throw new Error('Firestore unavailable during compensation');
      },
    });
    await expect(abandoned.set(adminUid, documentId, input())).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    expect(bucket.objects.size).toBe(3);
    expect(
      (await firestore.collection('modelos_activos_operaciones_imagen').get()).docs[0]?.data(),
    ).toMatchObject({ estado: 'cargando', cargaFinalizada: false });

    clock += 3 * 60 * 1000;
    const recovered = createAssetModelImagesService(firestore, bucket as never, {
      now: () => clock,
    });
    await recovered.remove(adminUid, documentId);
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );

    await recovered.set(adminUid, documentId, input());
    await recovered.remove(adminUid, documentId);
    expect(bucket.objects.size).toBe(0);
    expect((await firestore.collection('modelos_activos_operaciones_imagen').get()).empty).toBe(
      true,
    );
  });

  it('MOD-036 CAL-001 commits in reverse order, refuses replay drift and resumes after lost acknowledgement', async () => {
    const entered = deferred(),
      release = deferred();
    const delayed = createAssetModelImagesService(firestore, bucket as never, {
      beforeConfirm: () => {
        entered.resolve();
        return release.promise;
      },
    });
    const slow = { ...input(), operationId: 'barrier' };
    const done = delayed.set(adminUid, documentId, slow);
    await Promise.race([entered.promise, done]);
    const fast = await replacement('#00aa77');
    try {
      await service.set(adminUid, documentId, fast);
    } finally {
      release.resolve();
    }
    await done;
    await expectCommittedPair([slow]);
    const ref = firestore.collection('modelos_activos').doc(documentId);
    const old = (await ref.get()).get('imagen.version');
    const writer = createAssetModelImagesService(firestore, bucket as never, {
      afterConfirm: () => {
        throw new Error('respuesta perdida');
      },
    });
    const operation = { ...fast, operationId: 'lost' };
    await expect(writer.set(adminUid, documentId, operation)).rejects.toMatchObject({
      functionalCode: 'asset-model-image-reconciliation-required',
    });
    const version = (await ref.get()).get('imagen.version');
    expect(version).not.toBe(old);
    await service.set(adminUid, documentId, operation);
    await service.set(adminUid, documentId, slow);
    await expect(
      service.set(adminUid, documentId, { ...slow, operationId: 'lost' }),
    ).rejects.toThrow();
    expect((await ref.get()).get('imagen.version')).toBe(version);
    await expectCommittedPair([fast]);
  });
  it('CAL-001 retains last cut on invalid input, offline write, missing thumbnail and revocation', async () => {
    await service.set(adminUid, documentId, input());
    const next = await replacement('#ab1045');
    await expect(
      service.set(adminUid, documentId, { ...next, bytes: Buffer.from('corrupt') }),
    ).rejects.toThrow();
    bucket.offline = true;
    await expect(service.set(adminUid, documentId, next)).rejects.toThrow();
    bucket.offline = false;
    bucket.failNextThumbnailSave = true;
    await expect(service.set(adminUid, documentId, next)).rejects.toThrow();
    const revoked = createAssetModelImagesService(firestore, bucket as never, {
      beforeConfirm: async () => {
        await firestore.doc('usuarios/admin').update({ activo: false });
      },
    });
    await expect(revoked.set(adminUid, documentId, next)).rejects.toMatchObject({
      functionalCode: 'permission-denied',
    });
    await expectCommittedPair([input()]);
    console.info('CAL-001 recovered previous, queues=0 operations=0');
  });
  it('CAL-001 matches native and metadata from one cut and regenerates only from a verified source', async () => {
    await service.set(adminUid, documentId, input());
    const ref = firestore.doc('modelos_activos/' + documentId);
    const snapshot = (await ref.get()).get('imagen');
    const root = 'modelos-activos/' + documentId + '/versiones/' + snapshot.version + '/';
    const bytes = bucket.objects.get(root + 'native')!;
    const thumbnail = root + 'thumbnail.webp';
    bucket.objects.delete(thumbnail);
    const untracked = 'modelos-activos/' + documentId + '/versiones/not-linked/native';
    await bucket.file(untracked).save(Buffer.from('unknown'));
    expect(await service.reconcile(adminUid, documentId)).toEqual({
      version: snapshot.version,
      damaged: ['thumbnail'],
      unreferenced: [untracked],
    });
    bucket.objects.set(root + 'native', { ...bytes, bytes: Buffer.from('foreign') });
    await expect(service.repair(adminUid, documentId)).rejects.toThrow();
    bucket.objects.set(root + 'native', bytes);
    await ref.update({ imagen: snapshot });
    await service.repair(adminUid, documentId);
    const restored = await service.reconcile(adminUid, documentId);
    expect(restored).toMatchObject({ damaged: [], unreferenced: [untracked] });
    expect(restored.version).not.toBe(snapshot.version);
    expect((await ref.get()).get('imagen.sourceRef')).toBe(snapshot.sourceRef);
    await service.repair(adminUid, documentId);
    expect(await service.reconcile(adminUid, documentId)).toEqual(restored);
    await bucket
      .file(untracked)
      .delete({ ifGenerationMatch: bucket.objects.get(untracked)!.generation });
    await expectCommittedPair([input()]);
  });
  it('CAL-001 stops a cleanup with a foreign path or a conflicting generation', async () => {
    await service.set(adminUid, documentId, input());
    const job = firestore.doc('modelos_activos_limpiezas/synthetic');
    const path = [...bucket.objects.keys()].find((p) => p.endsWith('original.webp'))!;
    const prefix = 'modelos-activos/' + documentId + '/versiones/old/';
    const orphan = prefix + 'original.webp';
    await job.set({
      modeloId: documentId,
      version: 'old',
      originalPath: path,
      thumbnailPath: prefix + 'thumbnail.webp',
      originalGeneration: bucket.objects.get(path)!.generation,
    });
    await expect(service.cleanupDeleted(documentId)).rejects.toThrow();
    expect(bucket.objects.has(path)).toBe(true);
    await bucket.file(orphan).save(Buffer.from('old'));
    await job.update({ originalPath: orphan, originalGeneration: '0' });
    await expect(service.cleanupDeleted(documentId)).rejects.toThrow();
    expect(bucket.objects.has(orphan)).toBe(true);
    await job.update({ originalGeneration: bucket.objects.get(orphan)!.generation });
    await service.cleanupDeleted(documentId);
    await expectCommittedPair([input()]);
  });
  it('CAL-001 ACT-021 separates two assets and denies a transfer during publication', async () => {
    const area = firestore.doc('areas/a');
    await area.set({ activo: true });
    await firestore.doc('areas/other').set({ activo: true });
    const one = firestore.doc('activos/one'),
      two = firestore.doc('activos/two');
    await Promise.all(
      [one, two].map((ref, index) =>
        ref.set({ modeloId: documentId, areaId: index ? 'other' : 'a' }),
      ),
    );
    const writer = createAssetImagesService(firestore, bucket as never);
    const second = await replacement('#3366ff');
    await Promise.all([
      writer.set(adminUid, one.id, input()),
      writer.set(adminUid, two.id, second),
    ]);
    const versions = await Promise.all(
      [one, two].map(async (ref) => (await ref.get()).get('imagen')),
    );
    expect(versions[0].nativeSha256).not.toBe(versions[1].nativeSha256);
    await one.update({ modeloId: 'new' });
    await firestore.doc('usuarios/admin').update({
      rol: 'usuario',
      permisos: { activos: ['ver', 'editar'] },
      areaIds: ['a', 'other'],
    });
    const moved = createAssetImagesService(firestore, bucket as never, {
      beforeConfirm: async () => {
        await one.update({ areaId: 'b' });
      },
    });
    await expect(moved.set(adminUid, one.id, second)).rejects.toMatchObject({
      functionalCode: 'permission-denied',
    });
    await expect(writer.reconcile(adminUid, one.id)).rejects.toThrow();
    await one.update({ areaId: 'a' });
    for (const [i, ref] of [one, two].entries()) {
      expect((await ref.get()).get('imagen')).toEqual(versions[i]);
      expect(await writer.reconcile(adminUid, ref.id)).toEqual({
        version: versions[i].version,
        damaged: [],
        unreferenced: [],
      });
    }
    expect(bucket.objects.size).toBe(6);
    expect((await firestore.collection('activos_operaciones_imagen').get()).empty).toBe(true);
    expect((await firestore.collection('activos_limpiezas').get()).empty).toBe(true);
    console.info(
      'CAL-001 individual',
      JSON.stringify(
        versions.map((x) => [
          x.ownerId,
          x.version,
          x.nativeGeneration,
          x.originalGeneration,
          x.thumbnailGeneration,
        ]),
      ),
    );
  });

  it('CAL-001 preserves multiple immutable source takes and isolates unsupported bytes', async () => {
    const valid = input();
    const isolated = { ...valid, contentType: 'image/svg+xml', bytes: Buffer.from('<svg/>') };
    await service.set(adminUid, documentId, valid);
    const ref = firestore.doc('modelos_activos/' + documentId);
    const version = (await ref.get()).get('imagen.version');
    expect(await service.preserve(adminUid, documentId, 'A', valid)).toBe('preserved');
    expect(await service.preserve(adminUid, documentId, 'B', isolated)).toBe('quarantined');
    expect(await service.preserve(adminUid, documentId, 'B', isolated)).toBe('quarantined');
    await expect(service.preserve(adminUid, documentId, 'A', isolated)).rejects.toThrow();
    expect((await ref.collection('fuentes_foto').get()).size).toBe(2);
    expect((await ref.get()).get('imagen.version')).toBe(version);
    expect(bucket.objects.size).toBe(5);
  });

  it('CAL-001 rejects a missing object between readiness and publication', async () => {
    await service.set(adminUid, documentId, input());
    const previous = [...bucket.objects.keys()];
    const writer = createAssetModelImagesService(firestore, bucket as never, {
      beforeConfirm: () => {
        const missing = [...bucket.objects.keys()].find(
          (name) => name.endsWith('thumbnail.webp') && !previous.includes(name),
        )!;
        expect(bucket.objects.delete(missing)).toBe(true);
      },
    });
    await expect(writer.set(adminUid, documentId, await replacement('#aa3377'))).rejects.toThrow();
    await expectCommittedPair([input()]);
  });
});
