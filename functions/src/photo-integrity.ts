import { createHash } from 'node:crypto';
import type { getStorage } from 'firebase-admin/storage';
import {
  assetModelImagePaths,
  type PhotoOwner,
  type StoredImageDescriptor,
} from './asset-model-image-storage.js';
import { validDocumentId } from './inventory-scope.js';

export type Bucket = ReturnType<ReturnType<typeof getStorage>['bucket']>;
export type ImageManifest = StoredImageDescriptor & {
  owner: PhotoOwner;
  ownerId: string;
  sourceRef: string;
  transform: 'webp-1';
  status: 'ready';
  nativeType: string;
  nativeSize: number;
  nativeSha256: string;
  width: number;
  height: number;
  originalSize: number;
  sha256: string;
  thumbnailSize: number;
  thumbnailSha256: string;
};
export const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
export function assertCut(m: ImageManifest, owner: PhotoOwner, id: string) {
  if (
    !m ||
    !validDocumentId(id) ||
    !validDocumentId(m.version) ||
    m.ownerId !== id ||
    m.owner !== owner ||
    m.storageLayout !== 'versioned-v2' ||
    !m.nativeGeneration ||
    m.transform !== 'webp-1' ||
    m.status !== 'ready' ||
    !m.sourceRef ||
    !Number.isSafeInteger(m.nativeSize) ||
    m.nativeSize <= 0 ||
    m.nativeSize > 2097152 ||
    !Number.isSafeInteger(m.width) ||
    !Number.isSafeInteger(m.height) ||
    m.width < 1 ||
    m.height < 1 ||
    m.width > 10000 ||
    m.height > 10000 ||
    m.width * m.height > 40000000
  )
    throw new Error('No existe nativo acreditado de este titular y corte.');
}

export class DamagedPhoto extends Error {}
export async function checkObject(
  bucket: Bucket,
  path: string,
  generation: string | null | undefined,
  size: number,
  hash: string,
) {
  if (!generation || !Number.isSafeInteger(size) || size < 1 || size > 1600 * 1600 * 4 || !hash)
    throw new DamagedPhoto('Referencia incompleta');
  const file = bucket.file(path);
  const [metadata] = await file.getMetadata();
  if (metadata.generation !== generation) throw new DamagedPhoto('Generación distinta');
  const [bytes] = await file.download({ start: 0, end: size });
  if (
    bytes.length !== size ||
    digest(bytes) !== hash ||
    (await file.getMetadata())[0].generation !== generation
  )
    throw new DamagedPhoto('Objeto inconsistente');
  return bytes;
}

export function checkNative(bucket: Bucket, m: ImageManifest) {
  assertCut(m, m.owner, m.ownerId);
  return checkObject(
    bucket,
    assetModelImagePaths(m.ownerId, m, m.owner).native,
    m.nativeGeneration,
    m.nativeSize,
    m.nativeSha256,
  );
}

// Reconciliación de un solo titular. Un objeto sin referencia se reporta, nunca se borra por inferencia.
export async function inspectCut(
  bucket: Bucket,
  owner: PhotoOwner,
  id: string,
  m: ImageManifest | null,
  objects: string[],
) {
  const extra = new Set(objects);
  const damaged: string[] = [];
  if (m) {
    assertCut(m, owner, id);
    const paths = assetModelImagePaths(id, m, owner);
    for (const kind of ['native', 'original', 'thumbnail'] as const) {
      const name = paths[kind];
      const listed = extra.delete(name);
      try {
        await checkObject(
          bucket,
          name,
          m[`${kind}Generation`],
          m[`${kind}Size`],
          kind === 'original' ? m.sha256 : m[`${kind}Sha256`],
        );
        if (!listed) damaged.push(kind);
      } catch (error) {
        if (!(error instanceof DamagedPhoto) && Number((error as { code?: unknown }).code) !== 404)
          throw error;
        damaged.push(kind);
      }
    }
  }
  return { version: m?.version ?? null, damaged, unreferenced: [...extra].sort() };
}
