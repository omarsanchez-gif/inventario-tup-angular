import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import type { AssetMaintenanceHistory } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceGateway } from '../maintenance/general.gateway';
import { InventoryFacade } from './inventory.facade';

@Injectable()
export class MaintenanceHistoryFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly inventory = inject(InventoryFacade);
  private readonly gateway = inject(GeneralMaintenanceGateway);
  private readonly context = computed(() => {
    const user = this.auth.user(),
      asset = this.inventory.item();
    return user &&
      asset &&
      this.auth.can('activos', 'ver') &&
      this.auth.can('mantenimientos', 'ver')
      ? JSON.stringify([
          this.session.generation(),
          user.uid,
          user.rol,
          user.areaIds,
          asset.id,
          asset.tipoEstado,
        ])
      : '';
  });
  readonly available = computed(() => !!this.context());
  readonly expanded = signal(false);
  readonly result = signal<AssetMaintenanceHistory | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  private page = 1;
  private sequence = 0;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.close()));
    for (const module of ['activos', 'mantenimientos'] as const) {
      destroy.onDestroy(
        this.session.registerCapabilityListener(module, (change) => {
          if (change.action === 'ver' && !change.allowed) this.close();
        }),
      );
    }
    destroy.onDestroy(() => this.close());
    effect(() => {
      this.context();
      this.inventory.item();
      this.close();
    });
  }
  close() {
    this.sequence++;
    this.page = 1;
    this.expanded.set(false);
    this.loading.set(false);
    this.result.set(null);
    this.error.set(false);
  }
  async load(page = this.page) {
    const context = this.context(),
      asset = this.inventory.item();
    if (!context || !asset) return;
    const sequence = ++this.sequence;
    const capabilities = [
      this.session.captureCapability('activos', 'ver'),
      this.session.captureCapability('mantenimientos', 'ver'),
    ];
    const current = () =>
      sequence === this.sequence &&
      this.context() === context &&
      asset === this.inventory.item() &&
      capabilities.every((cap) => this.session.isCapabilityCurrent(cap));
    this.page = page;
    this.expanded.set(true);
    this.loading.set(true);
    this.result.set(null);
    this.error.set(false);
    try {
      const result = await this.gateway.history({
        operation: 'assetHistory',
        activoId: asset.id,
        view: asset.tipoEstado === 'archived' ? 'historico' : 'activo',
        page,
      });
      if (current()) this.result.set(result);
    } catch (error) {
      if (current()) {
        this.error.set(true);
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
}
