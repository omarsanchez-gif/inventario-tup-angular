import { createHash } from 'node:crypto';
import type { DocumentData } from 'firebase-admin/firestore';
import { assetModelImagePaths, type PhotoOwner } from './asset-model-image-storage.js';
import { validDocumentId } from './inventory-scope.js';

export type PhotoRow = {
  id: string;
  model: string;
  common?: DocumentData;
  own?: DocumentData;
  key: string;
};
type Load = (path: string, generation?: string) => Promise<Buffer>;
type Attempt =
  | { state: 'valid'; webp: string }
  | { state: 'missing' | 'corrupt' | 'broken' | 'temporary' | 'denied' | 'absent' };
const max = 256 * 1024;
async function read(
  owner: PhotoOwner,
  id: string,
  info: DocumentData | undefined,
  load: Load,
): Promise<Attempt> {
  if (info == null) return { state: 'absent' };
  const version = info['version'];
  const layout = info['storageLayout'] ?? 'legacy-v1';
  const generation = info['thumbnailGeneration'];
  if (
    !validDocumentId(id) ||
    !validDocumentId(version) ||
    !['legacy-v1', 'versioned-v2'].includes(layout) ||
    (info['owner'] !== undefined && info['owner'] !== owner) ||
    (info['ownerId'] !== undefined && info['ownerId'] !== id) ||
    (info['status'] !== undefined && info['status'] !== 'ready') ||
    (generation != null && (typeof generation !== 'string' || !/^\d+$/u.test(generation))) ||
    ((owner === 'activo' || info['nativeGeneration'] !== undefined) &&
      (layout !== 'versioned-v2' ||
        info['owner'] !== owner ||
        info['ownerId'] !== id ||
        !generation ||
        !info['nativeGeneration'] ||
        !info['thumbnailSha256'] ||
        !info['thumbnailSize'] ||
        info['status'] !== 'ready'))
  )
    return { state: 'broken' };
  const path = assetModelImagePaths(id, { version, storageLayout: layout }, owner).thumbnail;
  let bytes: Buffer;
  try {
    bytes = await load(path, generation ?? undefined);
  } catch (error) {
    const code = String((error as { code?: unknown })?.code);
    if (['401', '403', 'permission-denied', 'unauthenticated'].includes(code))
      return { state: 'denied' };
    if (code === '404') return { state: 'missing' };
    if (code === '412') return { state: 'broken' };
    return { state: 'temporary' };
  }
  if (
    bytes.length > max ||
    (info['thumbnailSize'] !== undefined && info['thumbnailSize'] !== bytes.length) ||
    (info['thumbnailSha256'] &&
      createHash('sha256').update(bytes).digest('hex') !== info['thumbnailSha256']) ||
    bytes.toString('ascii', 0, 4) !== 'RIFF' ||
    bytes.toString('ascii', 8, 12) !== 'WEBP'
  )
    return { state: 'corrupt' };
  const sharp = (await import('sharp')).default;
  try {
    const img = sharp(bytes, { failOn: 'warning', limitInputPixels: 256 * 256 });
    const m = await img.metadata();
    if (
      m.format !== 'webp' ||
      !m.width ||
      !m.height ||
      m.width > 256 ||
      m.height > 256 ||
      (m.pages ?? 1) > 1 ||
      m.exif ||
      m.xmp ||
      m.iptc
    )
      return { state: 'corrupt' };
    await img.raw().toBuffer();
  } catch {
    return { state: 'corrupt' };
  }
  return { state: 'valid', webp: bytes.toString('base64') };
}
export async function resolvePhotos(
  rows: PhotoRow[],
  load: Load,
  report: (incident: object) => void,
) {
  const common = new Map<string, Promise<Attempt>>();
  async function attempt(owner: PhotoOwner, id: string, info?: DocumentData) {
    const result = await read(owner, id, info, load);
    if (!['absent', 'valid', 'denied', 'temporary'].includes(result.state)) {
      report({
        event: 'inventory.photo',
        owner,
        reference: createHash('sha256')
          .update(JSON.stringify([owner, id, info?.['version']]))
          .digest('hex'),
        reason: result.state,
      });
    }
    return result;
  }
  return Promise.all(
    rows.map(async (row) => {
      let job = common.get(row.model);
      if (!job) {
        job = attempt('modelo', row.model, row.common);
        common.set(row.model, job);
      }
      const first = await job;
      if (first.state === 'denied' || first.state === 'temporary' || first.state === 'valid')
        return { ...row, result: first, individual: false, cacheable: first.state === 'valid' };
      const second = await attempt('activo', row.id, row.own);
      return {
        ...row,
        result: second,
        individual: true,
        cacheable: first.state === 'absent' && second.state === 'valid',
      };
    }),
  );
}
