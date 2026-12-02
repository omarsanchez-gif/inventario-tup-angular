import { httpsCallable, httpsCallableFromURL, type Functions } from 'firebase/functions';

export function categoriesReadCallable<Input, Output>(
  functions: Functions,
  origin = globalThis.location.origin,
) {
  if (
    functions.app.options.projectId === 'inventario-stg' &&
    (origin === 'https://inventario-stg.web.app' ||
      origin === 'https://inventario-stg.firebaseapp.com')
  ) {
    return httpsCallableFromURL<Input, Output>(functions, origin + '/api/listCategories');
  }
  return httpsCallable<Input, Output>(functions, 'listCategories');
}
