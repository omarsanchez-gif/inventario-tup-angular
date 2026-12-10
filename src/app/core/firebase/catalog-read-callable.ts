import { httpsCallable, httpsCallableFromURL, type Functions } from 'firebase/functions';

export type CatalogReadTarget =
  | 'getInventoryAssetThumbnails'
  | 'listMaintenanceVisits'
  | 'listResponsivas'
  | 'listInventoryAssets'
  | 'listCategories'
  | 'listManufacturers'
  | 'listAssetModels'
  | 'listCampuses'
  | 'listAreas';

export function stagingCallable<Input, Output>(
  functions: Functions,
  target: CatalogReadTarget | 'manageInventoryCustody' | 'manageMaintenanceSchedule',
  origin = globalThis.location.origin,
) {
  if (
    functions.app.options.projectId === 'inventario-stg' &&
    (origin === 'https://inventario-stg.web.app' ||
      origin === 'https://inventario-stg.firebaseapp.com')
  ) {
    return httpsCallableFromURL<Input, Output>(functions, origin + '/api/' + target);
  }
  return httpsCallable<Input, Output>(functions, target);
}

export const catalogReadCallable = stagingCallable;
