import { onCall } from 'firebase-functions/v2/https';
import { adminIdentity } from './authorization-runtime.js';
import { readInventoryThumbnails } from './inventory-thumbnails.js';

export const getInventoryAssetThumbnails = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  (request) => readInventoryThumbnails(adminIdentity(request.auth), request.data),
);
