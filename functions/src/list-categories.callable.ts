import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { listCategories as listRecords } from './admin-categories.js';
import { adminIdentity, authorizeRequest } from './authorization-runtime.js';
import { categoryDependencies, executeCategories } from './category-runtime.js';

export const listCategories = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    if (request.data?.operation === 'authorizeNavigation') {
      if (Object.keys(request.data).length !== 1) {
        throw new HttpsError('invalid-argument', 'La autorización no admite otros campos.');
      }
      return authorizeRequest({ ...request, data: {} });
    }
    return executeCategories(() =>
      listRecords(adminIdentity(request.auth), categoryDependencies()),
    );
  },
);
