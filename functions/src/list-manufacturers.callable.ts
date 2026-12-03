import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { listManufacturers as listRecords } from './admin-manufacturers.js';
import { adminIdentity, authorizeRequest } from './authorization-runtime.js';
import { manufacturerDependencies, executeManufacturers } from './manufacturer-runtime.js';

export const listManufacturers = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1) {
        throw new HttpsError('invalid-argument', 'La autorización no admite otros campos.');
      }
      return authorizeRequest({ ...request, data: {} });
    }
    return executeManufacturers(() =>
      listRecords(adminIdentity(request.auth), manufacturerDependencies()),
    );
  },
);
