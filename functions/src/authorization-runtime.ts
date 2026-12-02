import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import { defineString } from 'firebase-functions/params';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

import {
  AuthorizationError,
  bootstrapAuthorization as authorize,
} from './bootstrap-authorization.js';
import type { AdminIdentity } from './admin-users.js';
import { createAuthorizationRepository } from './firestore-repositories.js';

if (getApps().length === 0) initializeApp();

export const institutionalDomain = defineString('INSTITUTIONAL_DOMAIN', {
  default: 'tecplayacar.edu.mx',
  description: 'Dominio institucional permitido para autenticación.',
});
export const firestore = getFirestore();
const auth = getAuth();
const authorizationRepository = createAuthorizationRepository(firestore);

export const claims = {
  async getClaims(uid: string) {
    return (await auth.getUser(uid)).customClaims ?? {};
  },
  async setClaims(uid: string, value: { authorized: boolean; role: 'admin' | 'usuario' | null }) {
    await auth.setCustomUserClaims(uid, value);
  },
  async revokeRefreshTokens(uid: string) {
    await auth.revokeRefreshTokens(uid);
  },
};

export async function authorizeRequest(request: CallableRequest<unknown>) {
  try {
    if (
      request.data &&
      (typeof request.data !== 'object' || Object.keys(request.data as object).length > 0)
    ) {
      throw new HttpsError('invalid-argument', 'La solicitud debe estar vacía.');
    }
    return await authorize(
      request.auth
        ? {
            uid: request.auth.uid,
            email: typeof request.auth.token.email === 'string' ? request.auth.token.email : null,
            emailVerified: request.auth.token.email_verified === true,
          }
        : null,
      {
        repository: authorizationRepository,
        claims,
        logger,
        institutionalDomain: institutionalDomain.value(),
      },
    );
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    if (error instanceof AuthorizationError) {
      throw new HttpsError(error.functionsCode, error.message, {
        functionalCode: error.functionalCode,
      });
    }
    logger.error('Error no controlado en autorización.', {
      cause: error instanceof Error ? error.name : 'unknown',
    });
    throw new HttpsError('unavailable', 'El servicio no está disponible.', {
      functionalCode: 'service-unavailable',
    });
  }
}

export function adminIdentity(
  requestAuth: Readonly<{ uid: string; token: Readonly<Record<string, unknown>> }> | undefined,
): AdminIdentity | null {
  return requestAuth
    ? {
        uid: requestAuth.uid,
        authorized: requestAuth.token['authorized'] === true,
        role: requestAuth.token['role'],
      }
    : null;
}
