import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';
import type { PermissionModule } from '../../shared/models/catalog-permissions';

export function capabilityGuard(module: PermissionModule): CanActivateFn {
  return async () => {
    const auth = inject(AuthFacade);
    const router = inject(Router);
    const rounds = { categorias: 'categories', fabricantes: 'manufacturers' } as const;
    const round = module === 'categorias' || module === 'fabricantes' ? rounds[module] : 'standard';
    if (!(await auth.refreshAuthorization(round))) return router.createUrlTree(['/login']);
    return auth.can(module, 'ver') ? true : router.createUrlTree(['/dashboard']);
  };
}
