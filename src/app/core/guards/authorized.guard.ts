import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';

export const authorizedGuard: CanActivateFn = async (_, state) => {
  const auth = inject(AuthFacade);
  const router = inject(Router);
  await auth.initialize(state.url === '/activos' ? router.currentNavigation()?.id : undefined);
  return auth.authorized() ? true : router.createUrlTree(['/login']);
};
