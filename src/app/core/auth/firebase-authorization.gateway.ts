import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import type { BootstrapAuthorizationResult } from '../../shared/models/authorized-user';
import { categoriesReadCallable } from '../firebase/categories-read-callable';
import { FIREBASE_FUNCTIONS } from '../firebase/firebase.tokens';
import type { AuthorizationGateway } from './gateways';

@Injectable()
export class FirebaseAuthorizationGateway implements AuthorizationGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);

  async bootstrap(
    target: 'bootstrapAuthorization' | 'listCategories' = 'bootstrapAuthorization',
  ): Promise<BootstrapAuthorizationResult> {
    if (target === 'listCategories') {
      const authorize = categoriesReadCallable<
        { operation: 'authorizeNavigation' },
        BootstrapAuthorizationResult
      >(this.functions);
      return (await authorize({ operation: 'authorizeNavigation' })).data;
    }
    const authorize = httpsCallable<Record<string, never>, BootstrapAuthorizationResult>(
      this.functions,
      target,
    );
    return (await authorize({})).data;
  }
}
