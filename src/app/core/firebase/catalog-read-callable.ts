import { httpsCallable, httpsCallableFromURL, type Functions } from 'firebase/functions';

export type CatalogReadTarget =
  | 'getInventoryAssetThumbnails'
  | 'listInventoryAssets'
  | 'listCategories'
  | 'listManufacturers'
  | 'listAssetModels'
  | 'listCampuses'
  | 'listAreas';

export function catalogReadCallable<Input, Output>(
  functions: Functions,
  target: CatalogReadTarget,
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
