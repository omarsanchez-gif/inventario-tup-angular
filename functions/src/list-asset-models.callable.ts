import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { listAssetModels as listRecords } from './admin-asset-models.js';
import { adminIdentity, authorizeRequest } from './authorization-runtime.js';
import { assetModelDependencies, executeAssetModels } from './asset-model-runtime.js';

export const listAssetModels = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1) {
        throw new HttpsError('invalid-argument', 'La autorización no admite otros campos.');
      }
      return authorizeRequest({ ...request, data: {} });
    }
    return executeAssetModels(() =>
      listRecords(adminIdentity(request.auth), assetModelDependencies(), request.data),
    );
  },
);
