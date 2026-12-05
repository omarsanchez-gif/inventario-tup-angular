import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { InventoryGateway, type InventoryDetail, type Recipient } from './inventory.gateway';

@Injectable()
export class InventoryCustodyFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private context = this.scope.captureCapability('activos', 'asignar');
  private coverage = '';
  private searchSequence = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private requestId = crypto.randomUUID();
  readonly item = signal<InventoryDetail | null>(null);
  readonly options = signal<Recipient[]>([]);
  readonly selected = signal<Recipient | null>(null);
  readonly confirmed = signal(false);
  readonly saving = signal(false);
  readonly searching = signal(false);
  readonly searched = signal(false);
  readonly error = signal('');
  readonly stale = signal(false);
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.scope.registerInvalidationListener(() => this.close()));
    destroy.onDestroy(
      this.scope.registerCapabilityListener('activos', (c) => {
        if (!c.allowed && (c.action === 'asignar' || c.action === 'ver')) this.close();
      }),
    );
    destroy.onDestroy(() => this.close());
  }
  close() {
    clearTimeout(this.timer);
    this.searchSequence++;
    this.item.set(null);
    this.options.set([]);
    this.selected.set(null);
    this.confirmed.set(false);
    this.saving.set(false);
    this.searching.set(false);
    this.searched.set(false);
    this.error.set('');
    this.stale.set(false);
  }
  open(item: InventoryDetail) {
    this.close();
    this.context = this.scope.captureCapability('activos', 'asignar');
    this.coverage = JSON.stringify(this.auth.user()?.areaIds ?? []);
    this.requestId = crypto.randomUUID();
    this.item.set(item);
  }
  private current(item: InventoryDetail) {
    return (
      this.item() === item &&
      this.auth.can('activos', 'asignar') &&
      this.scope.isCapabilityCurrent(this.context) &&
      this.coverage === JSON.stringify(this.auth.user()?.areaIds ?? [])
    );
  }
  private async withSession<T>(call: () => Promise<T>, current: () => boolean) {
    try {
      return await call();
    } catch (error) {
      if ((error as { code?: string })?.code !== 'functions/unauthenticated' || !current())
        throw error;
      if (!(await this.auth.refreshAuthorization()) || !current()) throw error;
      return call();
    }
  }
  search(term: string) {
    const item = this.item();
    if (!item || !this.current(item) || this.stale() || this.saving()) return;
    clearTimeout(this.timer);
    const sequence = ++this.searchSequence;
    this.options.set([]);
    this.selected.set(null);
    this.error.set('');
    this.searched.set(false);
    const enough = term.trim().length >= 2;
    this.searching.set(enough);
    if (enough)
      this.timer = setTimeout(async () => {
        try {
          const results = await this.withSession(
            () => this.gateway.recipients(item.id, term.trim()),
            () => this.current(item) && sequence === this.searchSequence,
          );
          if (this.current(item) && sequence === this.searchSequence) {
            this.options.set(results);
            this.searched.set(true);
          }
        } catch (error) {
          if (this.current(item) && sequence === this.searchSequence) await this.failed(error);
        } finally {
          if (this.current(item) && sequence === this.searchSequence) this.searching.set(false);
        }
      }, 250);
  }
  choose(person: Recipient | undefined) {
    this.selected.set(person ?? null);
    this.requestId = crypto.randomUUID();
  }
  private async failed(error: unknown) {
    const code = (error as { code?: string })?.code;
    if (
      code === 'functions/permission-denied' ||
      code === 'functions/not-found' ||
      code === 'functions/failed-precondition' ||
      code === 'functions/unauthenticated'
    ) {
      this.stale.set(true);
      this.options.set([]);
      this.selected.set(null);
      this.error.set(
        'La ficha, el destinatario o su acceso cambiaron. Cierre y actualice la ficha.',
      );
    } else this.error.set('No se pudo completar la solicitud. Puede reintentar.');
    await this.auth.revalidatePermissionDenial(error);
  }
  async save() {
    const item = this.item(),
      person = this.selected();
    if (
      !item ||
      !this.current(item) ||
      this.saving() ||
      this.stale() ||
      (!item.custodiaId && (!person || (item.asignado === null && !this.confirmed())))
    )
      return false;
    this.saving.set(true);
    this.error.set('');
    try {
      const common = { id: item.id, expectedVersion: item.version, solicitudId: this.requestId };
      const operation = item.custodiaId
        ? { operation: 'return' as const, custodyId: item.custodiaId }
        : {
            operation: 'assign' as const,
            recipientId: person!.id,
            confirmarDisponibilidad: this.confirmed(),
          };
      const input = { ...common, ...operation };
      await this.withSession(
        () => this.gateway.changeCustody(input),
        () => this.current(item),
      );
      return this.current(item);
    } catch (error) {
      if (this.current(item)) await this.failed(error);
      return false;
    } finally {
      if (this.current(item)) this.saving.set(false);
    }
  }
}
