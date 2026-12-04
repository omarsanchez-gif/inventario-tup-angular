import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { adminIdentity, authorizeRequest, firestore } from './authorization-runtime.js';
import { consultInventory } from './inventory-query.js';

export const listInventoryAssets = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1)
        throw new HttpsError('invalid-argument', 'Solicitud inválida.');
      return authorizeRequest({ ...request, data: {} });
    }
    return consultInventory(firestore, adminIdentity(request.auth), request.data);
  },
);
