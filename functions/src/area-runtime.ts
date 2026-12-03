import * as logger from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';

import { AdminAreasError, type AdminAreasDependencies } from './admin-areas.js';
import { firestore } from './authorization-runtime.js';
import { createAdminAreasRepository } from './firestore-areas.repository.js';

const adminAreasRepository = createAdminAreasRepository(firestore);

export function areaDependencies(): AdminAreasDependencies {
  return { repository: adminAreasRepository };
}

export async function executeAreas<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminAreasError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Áreas.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}
