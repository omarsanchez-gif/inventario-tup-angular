import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { SessionScope } from '../../core/auth/session-scope';
import { AuthFacade } from '../../core/auth/auth.facade';
import {
  InventoryGateway,
  type AreaOption,
  type Cursor,
  type InventoryDetail,
  type InventoryFilter,
  type InventoryPageResult,
} from './inventory.gateway';

@Injectable()
export class InventoryFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private sequence = 0;
  readonly page = signal<InventoryPageResult | null>(null);
  readonly item = signal<InventoryDetail | null>(null);
  readonly areas = signal<readonly AreaOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.scope.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.scope.registerCapabilityListener('activos', (change) => {
        if (change.action === 'ver' && !change.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
  }
  clear(clearAreas = true) {
    this.sequence++;
    this.item.set(null);
    this.page.set(null);
    if (clearAreas) this.areas.set([]);
    this.error.set('');
    this.loading.set(false);
  }
  async load(
    filter: InventoryFilter,
    id: string | null,
    cursor: Cursor | null,
    includeAreas: boolean,
  ) {
    this.clear(false);
    if (!this.auth.can('activos', 'ver')) return;
    const sequence = this.sequence;
    const context = this.scope.captureCapability('activos', 'ver');
    const current = () =>
      this.sequence === sequence &&
      this.scope.isCapabilityCurrent(context) &&
      this.auth.can('activos', 'ver');
    this.loading.set(true);
    try {
      if (id) {
        const result = await this.gateway.detail(filter.view, id);
        if (current()) this.item.set(result.item);
      } else {
        const [page, options] = await Promise.all([
          this.gateway.list(filter, cursor),
          includeAreas ? this.gateway.areas() : null,
        ]);
        if (current()) {
          this.page.set(page);
          if (options) this.areas.set(options.areas);
        }
      }
    } catch (error) {
      if (current()) {
        this.error.set(id ? 'La ficha no está disponible.' : 'No se pudo consultar el inventario.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
}
