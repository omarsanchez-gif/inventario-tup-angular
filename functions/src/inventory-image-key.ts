import { createHash } from 'node:crypto';
import type { DocumentData } from 'firebase-admin/firestore';

function stamp(info: DocumentData | undefined) {
  return info == null
    ? null
    : [
        info['version'],
        info['storageLayout'],
        info['thumbnailGeneration'],
        info['thumbnailSize'],
        info['nativeGeneration'],
        info['thumbnailSha256'],
        info['owner'],
        info['ownerId'],
        info['status'],
      ];
}
// A shared key is safe only if no private candidate can be selected.
export function inventoryImageKey(
  id: string,
  asset: DocumentData,
  common: DocumentData | undefined,
) {
  const own = asset['imagen'];
  return createHash('sha256')
    .update(
      JSON.stringify([
        'thumbnail',
        asset['areaId'],
        asset['modeloId'],
        stamp(common),
        own == null ? null : [id, stamp(own)],
      ]),
    )
    .digest('base64url');
}
