import { computed, effect, inject, Injectable } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';

@Injectable({ providedIn: 'root' })
export class InventoryImageCache {
  private readonly auth = inject(AuthFacade);
  private readonly entries = new Map<string, { url: string; individual: boolean }>();
  private owner = '';
  readonly coverage = computed(() => {
    const user = this.auth.user();
    return JSON.stringify([user?.uid, user?.rol, user?.areaIds, this.auth.can('activos', 'ver')]);
  });

  constructor() {
    const scope = inject(SessionScope);
    scope.registerInvalidationListener(() => this.entries.clear());
    scope.registerCapabilityListener('activos', (change) => {
      if (change.action === 'ver' && !change.allowed) this.entries.clear();
    });
    effect(() => this.syncCoverage());
  }

  // Also check synchronously before the next Angular effect can run.
  private syncCoverage() {
    const owner = this.coverage();
    if (owner !== this.owner) {
      this.entries.clear();
      this.owner = owner;
    }
  }

  get(key: string) {
    this.syncCoverage();
    const hit = this.entries.get(key);
    if (hit) this.set(key, hit.url, hit.individual);
    return hit?.url;
  }

  isIndividual(key: string) {
    this.syncCoverage();
    return this.entries.get(key)?.individual === true;
  }
  set(key: string, url: string, individual = false) {
    this.syncCoverage();
    this.entries.delete(key);
    this.entries.set(key, { url, individual });
    if (this.entries.size > 32) this.entries.delete(this.entries.keys().next().value!);
  }

  discard(url: string) {
    for (const [key, value] of this.entries) {
      if (value.url === url) this.entries.delete(key);
    }
  }
}
