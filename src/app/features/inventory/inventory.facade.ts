import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { SessionScope } from '../../core/auth/session-scope';
import { AuthFacade } from '../../core/auth/auth.facade';
import {
  InventoryGateway,
  type AreaOption,
  type Cursor,
  type InventoryDetail,
  type InventoryFilter,
  type InventoryView,
  type InventoryItem,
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
  readonly images = signal<Record<string, string>>({});
  readonly imagesLoading = signal(false);
  hideImage(id: string) {
    this.images.update((urls) =>
      Object.fromEntries(Object.entries(urls).filter(([key]) => key !== id)),
    );
  }
  private async loadImages(
    view: InventoryView,
    items: readonly InventoryItem[],
    current: () => boolean,
  ) {
    const ids = items.filter((item) => item.tieneImagen).map((item) => item.id);
    if (!ids.length) return;
    this.imagesLoading.set(true);
    try {
      const images = await this.gateway.thumbnails(view, ids).catch(async (error: unknown) => {
        if ((error as { code?: string })?.code !== 'functions/unauthenticated' || !current())
          throw error;
        if (!(await this.auth.refreshAuthorization()) || !current()) throw error;
        return this.gateway.thumbnails(view, ids);
      });
      if (current())
        this.images.set(
          Object.fromEntries(
            images.flatMap((image) =>
              image.ids.map((id) => [id, 'data:image/webp;base64,' + image.webp]),
            ),
          ),
        );
    } catch (error) {
      if (current()) await this.auth.revalidatePermissionDenial(error);
    } finally {
      if (current()) this.imagesLoading.set(false);
    }
  }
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
    this.images.set({});
    this.imagesLoading.set(false);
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
        if (current()) {
          this.item.set(result.item);
          void this.loadImages(filter.view, [result.item], current);
        }
      } else {
        const [page, options] = await Promise.all([
          this.gateway.list(filter, cursor),
          includeAreas ? this.gateway.areas() : null,
        ]);
        if (current()) {
          this.page.set(page);
          void this.loadImages(filter.view, page.items, current);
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
