import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { SessionScope } from '../../core/auth/session-scope';
import { AuthFacade } from '../../core/auth/auth.facade';
import { InventoryImageCache } from './inventory-image-cache';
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
  private readonly cache = inject(InventoryImageCache);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private sequence = 0;
  readonly page = signal<InventoryPageResult | null>(null);
  readonly item = signal<InventoryDetail | null>(null);
  readonly choices = signal<InventoryPageResult['options']>(undefined);
  readonly areas = signal<readonly AreaOption[]>([]);
  readonly images = signal<Record<string, string>>({});
  readonly individual = signal<ReadonlySet<string>>(new Set());
  readonly defaults = signal<ReadonlySet<string>>(new Set());
  readonly imagesLoading = signal(false);
  hideImage(id: string) {
    const url = this.images()[id];
    if (url) this.cache.discard(url);
    this.images.update((urls) =>
      Object.fromEntries(Object.entries(urls).filter(([key]) => key !== id)),
    );
  }
  private async loadImages(
    view: InventoryView,
    items: readonly InventoryItem[],
    current: () => boolean,
  ) {
    const individual = new Set<string>();
    const missing = new Map<string, string | undefined>();
    const urls = new Map<string, string>();
    for (const item of items) {
      if (!item.tieneImagen) continue;
      const key = view === 'activo' ? item.imagenClave : undefined;
      const cached = key && this.cache.get(key);
      if (cached) {
        urls.set(item.id, cached);
        if (this.cache.isIndividual(key)) individual.add(item.id);
      } else missing.set(item.id, key);
    }
    this.individual.set(new Set(individual));
    if (urls.size) this.images.set(Object.fromEntries(urls));
    const ids = [...missing.keys()];
    if (!ids.length) return;
    this.imagesLoading.set(true);
    try {
      const images = await this.gateway.thumbnails(view, ids).catch(async (error: unknown) => {
        if ((error as { code?: string })?.code !== 'functions/unauthenticated' || !current())
          throw error;
        if (!(await this.auth.refreshAuthorization()) || !current()) throw error;
        return this.gateway.thumbnails(view, ids);
      });
      if (!current()) return;
      const defaults = new Set<string>();
      const downloaded = new Map<string, string>();
      for (const image of images) {
        const url = 'data:image/webp;base64,' + image.webp;
        for (const [index, id] of image.ids.entries()) {
          if (!missing.has(id)) continue;
          const key = missing.get(id);
          const received = image.keys?.[index] ?? image.imagenClave;
          if (key && received && received !== key) continue;
          if (image.fallback) {
            defaults.add(id);
            continue;
          }
          if (image.individual) individual.add(id);
          if (key && received && !image.noCache) this.cache.set(key, url, image.individual);
          downloaded.set(id, url);
        }
      }
      this.individual.set(new Set(individual));
      this.defaults.set(defaults);
      this.images.update((previous) => ({ ...previous, ...Object.fromEntries(downloaded) }));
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
    this.individual.set(new Set());
    this.defaults.set(new Set());
    this.images.set({});
    this.imagesLoading.set(false);
    this.item.set(null);
    this.page.set(null);
    if (clearAreas) {
      this.areas.set([]);
      this.choices.set(undefined);
    }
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
    const coverage = this.cache.coverage();
    const current = () =>
      this.sequence === sequence &&
      this.cache.coverage() === coverage &&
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
        const bundled = includeAreas && !filter.areaId;
        const [page, options] = await Promise.all([
          this.gateway.list(filter, cursor, bundled),
          includeAreas && !bundled ? this.gateway.areas() : null,
        ]);
        if (current()) {
          this.page.set(page);
          this.choices.set(page.options);
          void this.loadImages(filter.view, page.items, current);
          if (includeAreas) this.areas.set(options?.areas ?? page.areas ?? []);
        }
      }
    } catch (error) {
      if (current()) {
        this.choices.set(undefined);
        this.areas.set([]);
        this.error.set(
          filter.soloMantenimiento &&
            (error as { code?: string })?.code === 'functions/failed-precondition'
            ? 'Revisar la categoría configurada para mantenimiento.'
            : id
              ? 'La ficha no está disponible.'
              : 'No se pudo consultar el inventario.',
        );
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
}
