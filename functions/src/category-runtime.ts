import * as logger from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';

import { AdminCategoriesError, type AdminCategoriesDependencies } from './admin-categories.js';
import { firestore } from './authorization-runtime.js';
import { createAdminCategoriesRepository } from './firestore-categories.repository.js';

const adminCategoriesRepository = createAdminCategoriesRepository(firestore);

export function categoryDependencies(): AdminCategoriesDependencies {
  return { repository: adminCategoriesRepository };
}

export async function executeCategories<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminCategoriesError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Categorías.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}
