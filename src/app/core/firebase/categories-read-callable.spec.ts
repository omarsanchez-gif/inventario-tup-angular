import { initializeApp } from 'firebase/app';
import { getFunctions } from 'firebase/functions';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalogReadCallable } from './catalog-read-callable';

describe('CAT-029 ARE-061 ACT-022 Catalog callable origin', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it.each([
    'listResponsivas',
    'listInventoryAssets',
    'manageInventoryCustody',
    'getInventoryAssetThumbnails',
    'listCategories',
    'listManufacturers',
    'listAssetModels',
    'listCampuses',
    'listAreas',
  ] as const)(
    'routes %s only the staging project on its own Hosting domains through Hosting',
    async (target) => {
      const request = vi.fn(async () => Response.json({ data: {} }));
      vi.stubGlobal('fetch', request);
      const functions = getFunctions(
        initializeApp({ projectId: 'inventario-stg' }, 'categories-origin'),
      );
      for (const origin of [
        'https://inventario-stg.web.app',
        'https://inventario-stg.firebaseapp.com',
      ]) {
        await catalogReadCallable(functions, target, origin)({});
        expect(request).toHaveBeenLastCalledWith(
          origin + '/api/' + target,
          expect.objectContaining({ method: 'POST' }),
        );
      }
      await catalogReadCallable(functions, target, 'http://localhost:4200')({});
      expect(request).toHaveBeenLastCalledWith(
        'https://us-central1-inventario-stg.cloudfunctions.net/' + target,
        expect.objectContaining({ method: 'POST' }),
      );
      const demo = getFunctions(
        initializeApp({ projectId: 'demo-inventario-tup' }, 'categories-demo'),
      );
      await catalogReadCallable(demo, target, 'https://inventario-stg.web.app')({});
      expect(request).toHaveBeenLastCalledWith(
        'https://us-central1-demo-inventario-tup.cloudfunctions.net/' + target,
        expect.objectContaining({ method: 'POST' }),
      );
      expect(request).toHaveBeenCalledTimes(4);
    },
  );
});
