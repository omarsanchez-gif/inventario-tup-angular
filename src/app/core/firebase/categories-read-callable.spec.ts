import { initializeApp } from 'firebase/app';
import { getFunctions, httpsCallable, httpsCallableFromURL } from 'firebase/functions';
import { describe, expect, it, vi } from 'vitest';
import { catalogReadCallable } from './catalog-read-callable';

vi.mock('firebase/functions', { spy: true });

describe('CAT-029 ARE-061 Catalog callable origin', () => {
  it.each([
    'manageInventoryCustody',
    'getInventoryAssetThumbnails',
    'listCategories',
    'listManufacturers',
    'listAssetModels',
    'listCampuses',
    'listAreas',
  ] as const)(
    'routes %s only the staging project on its own Hosting domains through Hosting',
    (target) => {
      vi.clearAllMocks();
      const functions = getFunctions(
        initializeApp({ projectId: 'inventario-stg' }, 'categories-origin'),
      );
      for (const origin of [
        'https://inventario-stg.web.app',
        'https://inventario-stg.firebaseapp.com',
      ]) {
        catalogReadCallable(functions, target, origin);
        expect(httpsCallableFromURL).toHaveBeenLastCalledWith(functions, origin + '/api/' + target);
      }
      catalogReadCallable(functions, target, 'http://localhost:4200');
      expect(httpsCallable).toHaveBeenLastCalledWith(functions, target);
      const demo = getFunctions(
        initializeApp({ projectId: 'demo-inventario-tup' }, 'categories-demo'),
      );
      catalogReadCallable(demo, target, 'https://inventario-stg.web.app');
      expect(httpsCallable).toHaveBeenLastCalledWith(demo, target);
      expect(httpsCallableFromURL).toHaveBeenCalledTimes(2);
    },
  );
});
