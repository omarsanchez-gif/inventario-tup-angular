import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { InventoryGateway, type AssetCreateCatalogs, type AssetDraft } from './inventory.gateway';

@Injectable()
export class InventoryCreateFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private readonly destroy = inject(DestroyRef);
  private readonly context = this.scope.captureCapability('activos', 'crear');
  private readonly user = this.auth.user();
  private readonly coverage = JSON.stringify(this.user?.areaIds ?? []);
  readonly catalogs = signal<AssetCreateCatalogs | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  private requestNumber = 0;
  readonly looking = signal(false);
  async findModels(
    assetId: string | undefined,
    query: string,
    cursor: readonly string[] | null,
    selected: string,
  ) {
    const current = this.catalogs();
    if (!current || !this.current()) return;
    const generation = ++this.requestNumber;
    this.looking.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.createCatalogs({ query, cursor });
      if (generation !== this.requestNumber || !this.current()) return;

      const saved = current.modelos.find((m) => m.id === selected);
      const modelos = [...result.modelos];
      if (saved && !modelos.some((m) => m.id === selected)) modelos.unshift(saved);
      this.catalogs.set({
        ...current,
        modelos,
        next: result.next,
        modelMatches: result.modelMatches,
      });
    } catch (error) {
      if (generation === this.requestNumber && this.current()) {
        this.error.set('Vuelva a abrir la ficha para consultar los modelos.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (generation === this.requestNumber) this.looking.set(false);
    }
  }
  cancelSearch() {
    this.requestNumber++;
    this.looking.set(false);
  }
  private current() {
    const user = this.auth.user();
    return (
      !this.destroy.destroyed &&
      this.scope.isCapabilityCurrent(this.context) &&
      this.auth.can('activos', 'crear') &&
      user?.uid === this.user?.uid &&
      user?.rol === this.user?.rol &&
      JSON.stringify(user?.areaIds ?? []) === this.coverage
    );
  }
  async load() {
    if (!this.current() || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const catalogs = await this.gateway.createCatalogs();
      if (this.current()) this.catalogs.set(catalogs);
    } catch (error) {
      if (this.current()) {
        this.error.set('No se pudieron cargar las opciones de alta.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (this.current()) this.loading.set(false);
    }
  }
  async create(draft: AssetDraft) {
    if (!this.current() || this.saving() || !this.catalogs()) return null;
    this.saving.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.create(draft);
      return this.current() ? result : null;
    } catch (error) {
      if (this.current()) {
        const code = (error as { code?: string })?.code;
        switch (code) {
          case 'functions/already-exists':
            this.error.set('La placa ya está registrada.');
            break;
          case 'functions/permission-denied':
            this.error.set('Ya no tiene permiso para dar de alta en esa área.');
            break;
          case 'functions/invalid-argument':
            this.error.set('Revise los datos del activo.');
            break;
          case 'functions/failed-precondition':
            this.error.set(
              'Vuelva a abrir el alta para actualizar las opciones. Si el error persiste, solicite la revisión de los catálogos, la serie y los contadores.',
            );
            break;
          default:
            this.error.set('No se pudo confirmar el alta. Consulte la placa antes de reintentar.');
        }
        await this.auth.revalidatePermissionDenial(error);
      }
      return null;
    } finally {
      if (this.current()) this.saving.set(false);
    }
  }
}
