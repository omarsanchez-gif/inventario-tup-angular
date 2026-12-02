import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import type { BootstrapAuthorizationResult } from '../../shared/models/authorized-user';
import { FIREBASE_FUNCTIONS } from '../firebase/firebase.tokens';
import type { AuthorizationGateway } from './gateways';

@Injectable()
export class FirebaseAuthorizationGateway implements AuthorizationGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);

  async bootstrap(
    target: 'bootstrapAuthorization' | 'listCategories' = 'bootstrapAuthorization',
  ): Promise<BootstrapAuthorizationResult> {
    const callable = httpsCallable<
      { operation?: 'authorizeNavigation' },
      BootstrapAuthorizationResult
    >(this.functions, target);
    return (await callable(target === 'listCategories' ? { operation: 'authorizeNavigation' } : {}))
      .data;
  }
}
