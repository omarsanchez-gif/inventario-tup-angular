import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  InventoryGateway,
  type InventoryItem,
  type InventoryView,
  type Recipient,
} from './inventory.gateway';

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
  readonly item = signal<InventoryItem | null>(null);
  readonly holder = signal('');
  readonly term = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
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
    this.holder.set('');
    this.term.set('');
    this.page.set(1);
    this.total.set(0);
    this.options.set([]);
    this.selected.set(null);
    this.confirmed.set(false);
    this.saving.set(false);
    this.searching.set(false);
    this.searched.set(false);
    this.error.set('');
    this.stale.set(false);
  }
  open(row: InventoryItem, view: InventoryView, holder?: string) {
    const item = { ...row };
    this.close();
    this.context = this.scope.captureCapability('activos', 'asignar');
    this.coverage = JSON.stringify(this.auth.user()?.areaIds ?? []);
    this.requestId = crypto.randomUUID();
    this.item.set(item);
    if (!item.custodiaId) this.listRecipients();
    else if (holder) this.holder.set(holder);
    else void this.loadHolder(item, view);
  }
  private async loadHolder(item: InventoryItem, view: InventoryView) {
    try {
      const { item: detail } = await this.withSession(
        () => this.gateway.detail(view, item.id),
        () => this.current(item),
      );
      if (!this.current(item)) return;
      const current = detail.historial.find(
        (entry) => entry.id === item.custodiaId && !entry.devolucion,
      );
      if (
        !current ||
        !current.nombre ||
        detail.custodiaId !== item.custodiaId ||
        detail.version !== item.version
      ) {
        this.stale.set(true);
        this.error.set('La custodia cambió. Actualice los datos del activo.');
      } else this.holder.set(current.nombre);
    } catch (error) {
      if (this.current(item)) await this.failed(error);
    }
  }
  private current(item: InventoryItem) {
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
    this.term.set(term);
    this.listRecipients(1, true);
  }
  listRecipients(page = 1, debounce = false) {
    const item = this.item();
    if (!item || item.custodiaId || !this.current(item) || this.stale() || this.saving()) return;
    clearTimeout(this.timer);
    const sequence = ++this.searchSequence;
    this.options.set([]);
    this.selected.set(null);
    this.error.set('');
    this.searched.set(false);
    this.searching.set(true);
    const term = this.term().trim();
    const fetch = async () => {
      try {
        const results = await this.withSession(
          () => this.gateway.recipients(item.id, term, page),
          () => this.current(item) && sequence === this.searchSequence,
        );
        if (this.current(item) && sequence === this.searchSequence) {
          this.options.set(results.items);
          this.page.set(results.page);
          this.total.set(results.total);
          this.searched.set(true);
        }
      } catch (error) {
        if (this.current(item) && sequence === this.searchSequence) await this.failed(error);
      } finally {
        if (this.current(item) && sequence === this.searchSequence) this.searching.set(false);
      }
    };
    if (debounce) this.timer = setTimeout(fetch, 250);
    else void fetch();
  }
  choose(id: string) {
    this.selected.set(this.options().find((person) => person.id === id) ?? null);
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
        'El activo, el destinatario o su acceso cambiaron. Cierre y actualice los datos.',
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
      (item.custodiaId && !this.holder()) ||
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
