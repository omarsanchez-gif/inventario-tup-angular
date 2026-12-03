import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { listAreas as listRecords } from './admin-areas.js';
import { adminIdentity, authorizeRequest } from './authorization-runtime.js';
import { areaDependencies, executeAreas } from './area-runtime.js';

export const listAreas = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1) {
        throw new HttpsError('invalid-argument', 'La autorización no admite otros campos.');
      }
      return authorizeRequest({ ...request, data: {} });
    }
    return executeAreas(() => listRecords(adminIdentity(request.auth), areaDependencies()));
  },
);
