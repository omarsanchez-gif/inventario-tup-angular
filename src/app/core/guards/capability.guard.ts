import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';

import type { PermissionAction } from '../../shared/models/catalog-permissions';

const navigationRounds = {
  mantenimientos: 'standard',
  misMantenimientos: 'standard',
  misResponsivas: 'responsivas',
  responsivas: 'responsivas',
  activos: 'inventory',
  categorias: 'categories',
  fabricantes: 'manufacturers',
  modelosActivos: 'assetModels',
  campus: 'campuses',
  areas: 'areas',
} as const;

export function capabilityGuard(
  module: keyof typeof navigationRounds,
  action: PermissionAction = 'ver',
): CanActivateFn {
  return async () => {
    const auth = inject(AuthFacade);
    const router = inject(Router);
    if (!(await auth.refreshAuthorization(navigationRounds[module])))
      return router.createUrlTree(['/login']);
    return auth.can(module, action) ? true : router.createUrlTree(['/dashboard']);
  };
}
