import {
  invitationPath,
  validInvitationId,
} from '../../../../functions/src/maintenance-invitation';
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';

export const authorizedGuard: CanActivateFn = async (_, state) => {
  const auth = inject(AuthFacade);
  const router = inject(Router);
  await auth.initialize(state.url === '/activos' ? router.currentNavigation()?.id : undefined);
  if (auth.authorized()) return true;
  const prefix = '/' + invitationPath + '/';
  const id = state.url.startsWith(prefix) ? state.url.slice(prefix.length) : null;
  return validInvitationId(id)
    ? router.createUrlTree(['/login'], { queryParams: { invitacion: id } })
    : router.createUrlTree(['/login']);
};
