import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { InventoryGateway, type StatusOptions } from './inventory.gateway';

@Injectable()
export class InventoryStatusFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private readonly destroy = inject(DestroyRef);
  private readonly context = this.scope.captureCapability('activos', 'editar');
  private readonly user = this.auth.user();
  private readonly coverage = JSON.stringify(this.user?.areaIds ?? []);
  private solicitudId = crypto.randomUUID();
  readonly options = signal<StatusOptions | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  private current() {
    const user = this.auth.user();
    return (
      !this.destroy.destroyed &&
      this.scope.isCapabilityCurrent(this.context) &&
      this.auth.can('activos', 'editar') &&
      user?.uid === this.user?.uid &&
      user?.rol === this.user?.rol &&
      JSON.stringify(user?.areaIds ?? []) === this.coverage
    );
  }
  async load(id: string) {
    if (!this.current() || this.loading() || this.saving()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const options = await this.gateway.prepareStatus(id);
      if (this.current()) {
        this.options.set(options);
        this.solicitudId = crypto.randomUUID();
        return options;
      }
    } catch (error) {
      if (this.current()) {
        this.error.set('No se pudo consultar el estado del bien con su acceso actual.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (this.current()) this.loading.set(false);
    }
    return;
  }
  async save(id: string, estado: string) {
    const options = this.options();
    if (
      !this.current() ||
      !options?.estados.includes(estado) ||
      estado === options.estado ||
      this.saving()
    )
      return;
    this.saving.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.updateStatus(id, estado, options.version, this.solicitudId);
      if (this.current()) return result;
    } catch (error) {
      if (this.current()) {
        const code = (error as { code?: string })?.code;
        if (code === 'functions/failed-precondition') {
          this.options.set(null);
          this.error.set('El estado cambió. Consulte el valor actual antes de volver a guardar.');
        } else if (code === 'functions/permission-denied' || code === 'functions/not-found') {
          this.options.set(null);
          this.error.set('El bien ya no está disponible con su acceso actual.');
        } else {
          this.error.set('No se pudo confirmar el cambio. Puede reintentar.');
        }
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (this.current()) this.saving.set(false);
    }
    return;
  }
}
