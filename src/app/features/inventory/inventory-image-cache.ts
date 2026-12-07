import { computed, effect, inject, Injectable } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';

@Injectable({ providedIn: 'root' })
export class InventoryImageCache {
  private readonly auth = inject(AuthFacade);
  private readonly entries = new Map<string, string>();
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
    const url = this.entries.get(key);
    if (url) this.set(key, url);
    return url;
  }

  set(key: string, url: string) {
    this.syncCoverage();
    this.entries.delete(key);
    this.entries.set(key, url);
    if (this.entries.size > 32) this.entries.delete(this.entries.keys().next().value!);
  }

  discard(url: string) {
    for (const [key, value] of this.entries) {
      if (value === url) this.entries.delete(key);
    }
  }
}
