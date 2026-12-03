import * as logger from 'firebase-functions/logger';
import { HttpsError } from 'firebase-functions/v2/https';

import { AdminAssetModelsError, type AdminAssetModelsDependencies } from './admin-asset-models.js';
import { firestore } from './authorization-runtime.js';
import { createAdminAssetModelsRepository } from './firestore-asset-models.repository.js';

const repository = createAdminAssetModelsRepository(firestore);

export function assetModelDependencies(): AdminAssetModelsDependencies {
  return { repository };
}

export async function executeAssetModels<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AdminAssetModelsError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en Modelos de activos.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}
