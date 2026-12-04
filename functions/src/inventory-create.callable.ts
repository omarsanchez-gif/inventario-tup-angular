import { onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore } from './authorization-runtime.js';
import { createAsset, createCatalogs } from './inventory-create.js';
const options = {
  region: 'us-central1',
  invoker: 'public' as const,
  minInstances: 0,
  maxInstances: 20,
};
export const getInventoryAssetCreateCatalogs = onCall(options, (request) =>
  createCatalogs(firestore, adminIdentity(request.auth), request.data),
);
export const createInventoryAsset = onCall(options, (request) =>
  createAsset(firestore, adminIdentity(request.auth), request.data),
);
