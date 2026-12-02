import { inject, Injectable } from '@angular/core';
import {
  getIdTokenResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type IdTokenResult,
  type Unsubscribe,
  type User,
} from 'firebase/auth';

import { FIREBASE_AUTH } from '../firebase/firebase.tokens';
import { environment } from '../../../environments/environment';
import type { AuthGateway } from './gateways';

@Injectable()
export class FirebaseAuthGateway implements AuthGateway {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly provider = new GoogleAuthProvider();

  constructor() {
    this.provider.setCustomParameters({ prompt: 'select_account', hd: 'tecplayacar.edu.mx' });
  }

  async signInWithGoogle(): Promise<User> {
    if (environment.useEmulators) {
      return (
        await signInWithEmailAndPassword(
          this.auth,
          'admin.e2e@tecplayacar.edu.mx',
          'local-emulator-only',
        )
      ).user;
    }
    return (await signInWithPopup(this.auth, this.provider)).user;
  }

  observeSession(
    onSession: (user: User | null) => void,
    onError: (error: unknown) => void,
  ): Unsubscribe {
    return onAuthStateChanged(this.auth, onSession, onError);
  }

  refreshClaims(user: User, forceRefresh = true): Promise<IdTokenResult> {
    return getIdTokenResult(user, forceRefresh);
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }
}
