import { initializeApp } from 'firebase/app';
import { getFunctions, httpsCallable, httpsCallableFromURL } from 'firebase/functions';
import { describe, expect, it, vi } from 'vitest';
import { categoriesReadCallable } from './categories-read-callable';

vi.mock('firebase/functions', { spy: true });

describe('CAT-029 Categories callable origin', () => {
  it('routes only the staging project on its own Hosting domains through Hosting', () => {
    const functions = getFunctions(
      initializeApp({ projectId: 'inventario-stg' }, 'categories-origin'),
    );
    for (const origin of [
      'https://inventario-stg.web.app',
      'https://inventario-stg.firebaseapp.com',
    ]) {
      categoriesReadCallable(functions, origin);
      expect(httpsCallableFromURL).toHaveBeenLastCalledWith(
        functions,
        origin + '/api/listCategories',
      );
    }
    categoriesReadCallable(functions, 'http://localhost:4200');
    expect(httpsCallable).toHaveBeenLastCalledWith(functions, 'listCategories');
    const demo = getFunctions(
      initializeApp({ projectId: 'demo-inventario-tup' }, 'categories-demo'),
    );
    categoriesReadCallable(demo, 'https://inventario-stg.web.app');
    expect(httpsCallable).toHaveBeenLastCalledWith(demo, 'listCategories');
    expect(httpsCallableFromURL).toHaveBeenCalledTimes(2);
  });
});
