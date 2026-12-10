import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';

const navigationRounds = {
  misResponsivas: 'responsivas',
  responsivas: 'responsivas',
  activos: 'inventory',
  categorias: 'categories',
  fabricantes: 'manufacturers',
  modelosActivos: 'assetModels',
  campus: 'campuses',
  areas: 'areas',
} as const;

export function capabilityGuard(module: keyof typeof navigationRounds): CanActivateFn {
  return async () => {
    const auth = inject(AuthFacade);
    const router = inject(Router);
    if (!(await auth.refreshAuthorization(navigationRounds[module])))
      return router.createUrlTree(['/login']);
    return auth.can(module, 'ver') ? true : router.createUrlTree(['/dashboard']);
  };
}
