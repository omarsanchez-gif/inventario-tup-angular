import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { IdTokenResult, User } from 'firebase/auth';

import type {
  AuthorizedUser,
  BootstrapAuthorizationResult,
  UserRole,
} from '../../shared/models/authorized-user';
import { mapAuthError } from './auth-error.mapper';
import { AUTH_GATEWAY, AUTHORIZATION_GATEWAY } from './gateways';
import { SessionScope } from './session-scope';
import { isPermissionDenied } from './permission-denied';
import {
  hasPermission,
  type PermissionAction,
  type PermissionModule,
} from '../../shared/models/catalog-permissions';

import { invitationRoute } from '../../../../functions/src/maintenance-invitation';

class StaleSessionError extends Error {}

const catalogTargets = {
  categories: 'listCategories',
  manufacturers: 'listManufacturers',
  assetModels: 'listAssetModels',
  campuses: 'listCampuses',
  areas: 'listAreas',
  responsivas: 'listResponsivas',
  inventory: 'listInventoryAssets',
} as const;
type CatalogRound = keyof typeof catalogTargets;
type AuthorizationRound = 'standard' | CatalogRound | 'after-denial';

function matchesProfile(
  token: IdTokenResult,
  profile: BootstrapAuthorizationResult,
  checkSubject: boolean,
): boolean {
  return (
    (!checkSubject || token.claims['sub'] === profile.uid) &&
    token.claims['authorized'] === true &&
    token.claims['role'] === profile.rol
  );
}

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly authGateway = inject(AUTH_GATEWAY);
  private readonly authorizationGateway = inject(AUTHORIZATION_GATEWAY);
  private readonly router = inject(Router);
  private readonly sessionScope = inject(SessionScope);
  private readonly userState = signal<AuthorizedUser | null>(null);
  private readonly loadingState = signal(true);
  private readonly initializedState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private initializationPromise: Promise<void> | null = null;
  private authorizationPromise: Promise<BootstrapAuthorizationResult> | null = null;
  private catalogRound: CatalogRound | null = null;
  private denialAuthorizationPromise: Promise<boolean> | null = null;
  private denialRevision = 0;
  private denialCoveredRevision = 0;
  private denialCycle = 0;
  private authorizationUid: string | null = null;
  private sessionUid: string | null = null;
  private authorizationGeneration = 0;
  private authorizationAttempt = 0;
  private inventoryEntry: { navigationId: number; attempt: number } | null = null;
  private firebaseUser: User | null = null;

  readonly user = this.userState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly initialized = this.initializedState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly authorized = computed(() => this.userState() !== null);
  readonly role = computed<UserRole | null>(() => this.userState()?.rol ?? null);

  can(module: PermissionModule, action: PermissionAction): boolean {
    const user = this.userState();
    return hasPermission(user?.rol ?? null, user?.permisos, module, action);
  }

  async revalidatePermissionDenial(error: unknown): Promise<boolean> {
    if (!isPermissionDenied(error)) return false;
    this.denialRevision += 1;
    if (this.denialAuthorizationPromise) return this.denialAuthorizationPromise;
    const cycle = this.denialCycle;
    const operation = Promise.resolve().then(() => this.runDenialRevalidation(cycle));
    this.denialAuthorizationPromise = operation;
    const cleanup = (): void => {
      if (this.denialAuthorizationPromise === operation) this.denialAuthorizationPromise = null;
    };
    void operation.then(cleanup, cleanup);
    return operation;
  }

  async refreshAuthorization(round: AuthorizationRound = 'standard'): Promise<boolean> {
    await this.initialize();
    const user = this.firebaseUser;
    if (!user) return false;
    const entry = this.inventoryEntry;
    this.inventoryEntry = null;
    if (
      round === 'inventory' &&
      entry &&
      entry.attempt === this.authorizationAttempt &&
      entry.navigationId === this.router.currentNavigation()?.id &&
      this.userState()?.uid === user.uid
    )
      return true;
    const generation = this.authorizationGeneration;
    // Una ronda de otro catálogo o de foco espera la ronda de lectura anterior.
    while (
      round !== 'after-denial' &&
      this.catalogRound &&
      round !== this.catalogRound &&
      this.authorizationPromise
    ) {
      await this.authorizationPromise.catch(() => undefined);
      if (!this.isCurrentSession(user.uid, generation)) return false;
    }
    let attempt = this.authorizationAttempt;
    try {
      const operation = this.authorize(user, generation, round);
      attempt = this.authorizationAttempt;
      await operation;
      this.requireCurrentAuthorization(user.uid, generation, attempt);
      return true;
    } catch (error) {
      if (
        error instanceof StaleSessionError ||
        !this.isCurrentAuthorization(user.uid, generation, attempt)
      ) {
        return false;
      }
      this.invalidateSession(null, true);
      this.errorState.set(mapAuthError(error));
      await this.safeSignOut();
      await this.navigateToLogin();
      return false;
    }
  }

  initialize(inventoryNavigationId?: number): Promise<void> {
    if (this.initializationPromise) return this.initializationPromise;
    this.initializationPromise = new Promise<void>((resolve) => {
      let completed = false;
      const finish = (): void => {
        if (!completed) {
          completed = true;
          this.initializedState.set(true);
          this.loadingState.set(false);
          resolve();
        }
      };
      this.authGateway.observeSession(
        (user) => {
          const initialNavigation = inventoryNavigationId;
          inventoryNavigationId = undefined;
          void this.handleSession(user, initialNavigation).finally(finish);
        },
        (error) => {
          this.invalidateSession(null, true);
          this.errorState.set(mapAuthError(error));
          void this.navigateToLogin();
          finish();
        },
      );
    });
    return this.initializationPromise;
  }

  async login(invitation?: string | null): Promise<void> {
    await this.initialize();
    let operationUid = this.sessionUid;
    let operationGeneration = this.authorizationGeneration;
    let operationAttempt: number | null = null;
    this.loadingState.set(true);
    this.errorState.set(null);
    try {
      const user = await this.authGateway.signInWithGoogle();
      this.firebaseUser = user;
      operationUid = user.uid;
      operationGeneration = this.activateSession(user.uid);
      const authorization = this.authorize(user, operationGeneration);
      operationAttempt = this.authorizationAttempt;
      await authorization;
      this.requireCurrentAuthorization(user.uid, operationGeneration, operationAttempt);
      await this.router.navigateByUrl(invitationRoute(invitation), { replaceUrl: true });
    } catch (error) {
      if (
        error instanceof StaleSessionError ||
        !this.isCurrentSession(operationUid, operationGeneration) ||
        (operationAttempt !== null &&
          !this.isCurrentAuthorization(operationUid, operationGeneration, operationAttempt))
      ) {
        return;
      }
      this.invalidateSession(null, true);
      this.errorState.set(mapAuthError(error));
      await this.safeSignOut();
      this.loadingState.set(false);
    } finally {
      if (
        this.isCurrentSession(operationUid, operationGeneration) &&
        (operationAttempt === null ||
          this.isCurrentAuthorization(operationUid, operationGeneration, operationAttempt))
      )
        this.loadingState.set(false);
    }
  }

  async logout(): Promise<void> {
    this.loadingState.set(true);
    this.invalidateSession(null, true);
    try {
      await this.authGateway.signOut();
    } finally {
      this.loadingState.set(false);
      await this.navigateToLogin();
    }
  }

  private async handleSession(user: User | null, inventoryNavigationId?: number): Promise<void> {
    if (!user) {
      this.firebaseUser = null;
      const hadSession = this.sessionUid !== null;
      this.invalidateSession(null);
      if (hadSession || this.initializedState()) await this.navigateToLogin();
      return;
    }
    this.firebaseUser = user;
    const generation = this.activateSession(user.uid);
    let attempt = this.authorizationAttempt;
    this.loadingState.set(true);
    try {
      const operation = this.authorize(
        user,
        generation,
        inventoryNavigationId === undefined ? 'standard' : 'inventory',
      );
      attempt = this.authorizationAttempt;
      await operation;
      if (
        inventoryNavigationId !== undefined &&
        this.isCurrentAuthorization(user.uid, generation, attempt)
      ) {
        this.inventoryEntry = { navigationId: inventoryNavigationId, attempt };
      }
    } catch (error) {
      if (error instanceof StaleSessionError || !this.isCurrentSession(user.uid, generation))
        return;
      this.invalidateSession(null, true);
      this.errorState.set(mapAuthError(error));
      await this.safeSignOut();
      this.loadingState.set(false);
      // The initial guard redirects after initialization. Waiting on the login guard here
      // would make it wait for its own initialization to finish.
      if (inventoryNavigationId === undefined) await this.navigateToLogin();
    } finally {
      if (this.isCurrentAuthorization(user.uid, generation, attempt)) this.loadingState.set(false);
    }
  }

  private authorize(
    user: User,
    generation: number,
    round: AuthorizationRound = 'standard',
  ): Promise<BootstrapAuthorizationResult> {
    if (
      round !== 'after-denial' &&
      (!this.catalogRound || round === this.catalogRound) &&
      this.authorizationPromise &&
      this.authorizationUid === user.uid &&
      this.authorizationGeneration === generation
    ) {
      return this.authorizationPromise;
    }
    this.authorizationUid = user.uid;
    this.catalogRound = round === 'standard' || round === 'after-denial' ? null : round;
    const attempt = ++this.authorizationAttempt;
    const operation = this.performAuthorization(user, generation, attempt, this.catalogRound).catch(
      (error) => {
        this.requireCurrentAuthorization(user.uid, generation, attempt);
        throw error;
      },
    );
    this.authorizationPromise = operation;
    const cleanup = (): void => {
      if (this.authorizationPromise !== operation) return;
      this.authorizationPromise = null;
      this.catalogRound = null;
      this.authorizationUid = null;
    };
    void operation.then(cleanup, cleanup);
    return operation;
  }

  private async performAuthorization(
    user: User,
    generation: number,
    attempt: number,
    catalogRound: CatalogRound | null,
  ): Promise<BootstrapAuthorizationResult> {
    const profile = await this.authorizationGateway.bootstrap(
      catalogRound ? catalogTargets[catalogRound] : 'bootstrapAuthorization',
    );
    this.requireCurrentAuthorization(user.uid, generation, attempt);
    if (catalogRound !== null && profile.uid !== user.uid)
      throw { details: { functionalCode: 'service-unavailable' } };
    const reuseToken = catalogRound !== null && profile.claimsUpdated === false;
    let token = await this.authGateway.refreshClaims(user, !reuseToken);
    this.requireCurrentAuthorization(user.uid, generation, attempt);
    if (reuseToken && !matchesProfile(token, profile, true)) {
      token = await this.authGateway.refreshClaims(user, true);
      this.requireCurrentAuthorization(user.uid, generation, attempt);
    }
    if (!matchesProfile(token, profile, catalogRound !== null)) {
      throw { details: { functionalCode: 'service-unavailable' } };
    }
    const previous = this.userState();
    this.sessionScope.reconcileAdminAccess(previous?.rol ?? null, profile.rol);
    this.userState.set(profile);
    this.sessionScope.reconcileCapabilities(
      previous?.rol ?? null,
      previous?.permisos,
      profile.rol,
      profile.permisos,
    );
    this.errorState.set(null);
    return profile;
  }

  private activateSession(uid: string): number {
    if (this.sessionUid !== uid) {
      this.sessionUid = uid;
      this.authorizationGeneration += 1;
      this.sessionScope.invalidate();
      this.clearState();
    }
    return this.authorizationGeneration;
  }

  private invalidateSession(uid: null, force = false): void {
    this.firebaseUser = null;
    if (force || this.sessionUid !== uid) {
      this.sessionUid = uid;
      this.authorizationGeneration += 1;
      this.sessionScope.invalidate();
    }
    this.clearState();
  }

  private requireCurrentSession(uid: string, generation: number): void {
    if (!this.isCurrentSession(uid, generation)) {
      throw new StaleSessionError('La respuesta pertenece a una sesión anterior.');
    }
  }

  private isCurrentSession(uid: string | null, generation: number): boolean {
    return this.sessionUid === uid && this.authorizationGeneration === generation;
  }

  private clearState(): void {
    this.inventoryEntry = null;
    const previous = this.userState();
    this.sessionScope.reconcileAdminAccess(previous?.rol ?? null, null);
    this.userState.set(null);
    this.authorizationPromise = null;
    this.catalogRound = null;
    this.authorizationUid = null;
    this.denialAuthorizationPromise = null;
    this.denialRevision = 0;
    this.denialCoveredRevision = 0;
    this.denialCycle += 1;
  }

  private requireCurrentAuthorization(uid: string, generation: number, attempt: number): void {
    if (!this.isCurrentAuthorization(uid, generation, attempt)) {
      throw new StaleSessionError('La respuesta pertenece a una autorización anterior.');
    }
  }

  private isCurrentAuthorization(uid: string | null, generation: number, attempt: number): boolean {
    return this.isCurrentSession(uid, generation) && this.authorizationAttempt === attempt;
  }

  private async runDenialRevalidation(cycle: number): Promise<boolean> {
    while (cycle === this.denialCycle && this.denialCoveredRevision < this.denialRevision) {
      const coveredRevision = this.denialRevision;
      if (!(await this.refreshAuthorization('after-denial')) || cycle !== this.denialCycle)
        return false;
      this.denialCoveredRevision = coveredRevision;
    }
    return cycle === this.denialCycle;
  }

  private async safeSignOut(): Promise<void> {
    try {
      await this.authGateway.signOut();
    } catch {
      // El error funcional original tiene prioridad.
    }
  }

  private async navigateToLogin(): Promise<void> {
    if (this.router.url !== '/login') {
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    }
  }
}
