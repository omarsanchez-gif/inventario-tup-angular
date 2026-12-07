import { createHash } from 'node:crypto';

export function inventoryImageKey(
  modelId: string,
  image: { version: string; storageLayout?: string; thumbnailGeneration?: string },
) {
  return createHash('sha256')
    .update(
      JSON.stringify([modelId, image.version, image.storageLayout, image.thumbnailGeneration]),
    )
    .digest('base64url');
}
