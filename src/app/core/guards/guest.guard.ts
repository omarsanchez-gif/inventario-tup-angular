import { invitationRoute } from '../../../../functions/src/maintenance-invitation';
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';

export const guestGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthFacade);
  const router = inject(Router);
  await auth.initialize();
  return auth.authorized()
    ? router.parseUrl(invitationRoute(route.queryParamMap.get('invitacion')))
    : true;
};
