import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { listCampuses as listRecords } from './admin-campuses.js';
import { adminIdentity, authorizeRequest } from './authorization-runtime.js';
import { campusDependencies, executeCampuses } from './campus-runtime.js';

export const listCampuses = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1) {
        throw new HttpsError('invalid-argument', 'La autorización no admite otros campos.');
      }
      return authorizeRequest({ ...request, data: {} });
    }
    return executeCampuses(() => listRecords(adminIdentity(request.auth), campusDependencies()));
  },
);
