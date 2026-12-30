import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { InventoryGateway, type EditOptions, type EditableDraft } from './inventory.gateway';

@Injectable()
export class InventoryEditFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private readonly destroy = inject(DestroyRef);
  private readonly context = this.scope.captureCapability('activos', 'editar');
  private readonly user = this.auth.user();
  private readonly coverage = JSON.stringify(this.user?.areaIds ?? []);
  private solicitudId = crypto.randomUUID();
  readonly options = signal<EditOptions | null>(null);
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
    const current = this.options();
    if (!current || !this.current()) return;
    const generation = ++this.requestNumber;
    this.looking.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.prepareEdit(assetId!, { query, cursor });
      if (generation !== this.requestNumber || !this.current()) return;
      if (result.version !== current.version) throw Error('version');
      const saved = current.modelos.find((m) => m.id === selected);
      const modelos = [...result.modelos];
      if (saved && !modelos.some((m) => m.id === selected)) modelos.unshift(saved);
      this.options.set({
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
      const options = await this.gateway.prepareEdit(id);
      if (this.current()) {
        this.options.set(options);
        this.solicitudId = crypto.randomUUID();
        return options;
      }
    } catch (error) {
      if (this.current()) {
        this.error.set('No se pudo cargar la ficha del activo con su acceso actual.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (this.current()) this.loading.set(false);
    }
    return;
  }
  async save(id: string, draft: EditableDraft) {
    const options = this.options();
    if (!this.current() || !options || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.edit(id, draft, options.version, this.solicitudId);
      if (this.current()) return result;
    } catch (error) {
      if (this.current()) {
        const code = (error as { code?: string })?.code;
        if (code === 'functions/failed-precondition') {
          this.options.set(null);
          this.error.set(
            (error as { details?: { code?: string } }).details?.code === 'visita-pendiente'
              ? 'Solicite a Sistemas cerrar o cancelar la visita antes de archivar o reclasificar el equipo.'
              : 'Actualice la ficha y sus opciones antes de volver a guardar.',
          );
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
