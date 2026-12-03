import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import type { BootstrapAuthorizationResult } from '../../shared/models/authorized-user';
import { catalogReadCallable } from '../firebase/catalog-read-callable';
import { FIREBASE_FUNCTIONS } from '../firebase/firebase.tokens';
import type { AuthorizationGateway, AuthorizationTarget } from './gateways';

@Injectable()
export class FirebaseAuthorizationGateway implements AuthorizationGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);

  async bootstrap(
    target: AuthorizationTarget = 'bootstrapAuthorization',
  ): Promise<BootstrapAuthorizationResult> {
    if (target !== 'bootstrapAuthorization') {
      const authorize = catalogReadCallable<
        { operation: 'authorizeNavigation' },
        BootstrapAuthorizationResult
      >(this.functions, target);
      return (await authorize({ operation: 'authorizeNavigation' })).data;
    }
    const authorize = httpsCallable<Record<string, never>, BootstrapAuthorizationResult>(
      this.functions,
      target,
    );
    return (await authorize({})).data;
  }
}
