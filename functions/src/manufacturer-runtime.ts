import * as logger from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';

import {
  AdminManufacturersError,
  type AdminManufacturersDependencies,
} from './admin-manufacturers.js';
import { firestore } from './authorization-runtime.js';
import { createAdminManufacturersRepository } from './firestore-manufacturers.repository.js';

const adminManufacturersRepository = createAdminManufacturersRepository(firestore);

export function manufacturerDependencies(): AdminManufacturersDependencies {
  return { repository: adminManufacturersRepository };
}

export async function executeManufacturers<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminManufacturersError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Fabricantes.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}
