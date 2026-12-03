import * as logger from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';

import { AdminCampusesError, type AdminCampusesDependencies } from './admin-campuses.js';
import { firestore } from './authorization-runtime.js';
import { createAdminCampusesRepository } from './firestore-campuses.repository.js';

const adminCampusesRepository = createAdminCampusesRepository(firestore);

export function campusDependencies(): AdminCampusesDependencies {
  return { repository: adminCampusesRepository };
}

export async function executeCampuses<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminCampusesError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Campus.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}
