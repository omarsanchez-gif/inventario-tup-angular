import * as logger from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  AdminUsersError,
  createAuthorizedUser as createUser,
  deleteAuthorizedUser as deleteUser,
  listAuthorizedUsers as listUsers,
  setAuthorizedUserStatus as setUserStatus,
  setAuthorizedUserPermissions as setUserPermissions,
  updateAuthorizedUser as updateUser,
  type AdminUsersDependencies,
} from './admin-users.js';
import {
  adminIdentity,
  authorizeRequest,
  claims,
  firestore,
  institutionalDomain,
} from './authorization-runtime.js';
import { createAdminUsersRepository } from './firestore-repositories.js';

const adminUsersRepository = createAdminUsersRepository(firestore);

const options = {
  invoker: 'public' as const,
  maxInstances: 20,
  region: 'us-central1' as const,
};

function adminDependencies(): AdminUsersDependencies {
  return {
    repository: adminUsersRepository,
    claims,
    institutionalDomain: institutionalDomain.value(),
    logger,
  };
}

async function executeAdmin<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminUsersError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Usuarios.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}

export const bootstrapAuthorization = onCall(options, authorizeRequest);

export const listAuthorizedUsers = onCall(options, async (request) =>
  executeAdmin(() => listUsers(adminIdentity(request.auth), adminDependencies())),
);

export const createAuthorizedUser = onCall(options, async (request) =>
  executeAdmin(() => createUser(adminIdentity(request.auth), request.data, adminDependencies())),
);

export const updateAuthorizedUser = onCall(options, async (request) =>
  executeAdmin(() => updateUser(adminIdentity(request.auth), request.data, adminDependencies())),
);

export const setAuthorizedUserStatus = onCall(options, async (request) =>
  executeAdmin(() => setUserStatus(adminIdentity(request.auth), request.data, adminDependencies())),
);

export const setAuthorizedUserPermissions = onCall(options, async (request) =>
  executeAdmin(() =>
    setUserPermissions(adminIdentity(request.auth), request.data, adminDependencies()),
  ),
);

export const deleteAuthorizedUser = onCall(options, async (request) =>
  executeAdmin(() => deleteUser(adminIdentity(request.auth), request.data, adminDependencies())),
);
