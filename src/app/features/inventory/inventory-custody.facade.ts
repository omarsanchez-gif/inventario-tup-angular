import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  InventoryGateway,
  type InventoryItem,
  type Recipient,
  type CustodyImpact,
} from './inventory.gateway';

@Injectable()
export class InventoryCustodyFacade {
  private readonly gateway = inject(InventoryGateway);
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private context = this.scope.captureCapability('activos', 'asignar');
  private coverage = '';
  private requestId = crypto.randomUUID();
  readonly item = signal<InventoryItem | null>(null);
  readonly options = signal<Recipient[]>([]);
  readonly selected = signal<Recipient | null>(null);
  readonly transferring = signal(false);
  readonly impact = signal<CustodyImpact | null>(null);
  readonly checking = signal(false);
  readonly reviewed = signal(false);
  readonly reviewRequired = computed(
    () => !!this.impact() && (this.impact()!.review || this.physical()),
  );
  async loadImpact(item: InventoryItem) {
    this.checking.set(true);
    try {
      const impact = await this.withSession(
        () => this.gateway.impact(item.id),
        () => this.current(item),
      );
      if (this.current(item)) this.impact.set(impact);
    } catch (error) {
      if (this.current(item)) {
        await this.failed(error);
        if (this.current(item)) this.stale.set(true);
      }
    } finally {
      if (this.current(item)) this.checking.set(false);
    }
  }
  transfer(enabled: boolean) {
    this.transferring.set(enabled);
    this.physical.set(false);
    this.options.set([]);
    this.choose('');
    this.error.set('');
    this.searched.set(false);
    if (enabled) void this.listRecipients();
  }
  readonly physical = signal(false);
  changeDestination(physical: boolean) {
    this.physical.set(physical);
    this.options.set([]);
    this.choose('');
    void this.listRecipients();
  }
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
    this.item.set(null);
    this.impact.set(null);
    this.transferring.set(false);
    this.checking.set(false);
    this.reviewed.set(false);
    this.physical.set(false);
    this.options.set([]);
    this.selected.set(null);
    this.confirmed.set(false);
    this.saving.set(false);
    this.searching.set(false);
    this.searched.set(false);
    this.error.set('');
    this.stale.set(false);
  }
  open(row: InventoryItem) {
    const item = { ...row };
    this.close();
    this.context = this.scope.captureCapability('activos', 'asignar');
    this.coverage = JSON.stringify(this.auth.user()?.areaIds ?? []);
    this.requestId = crypto.randomUUID();
    this.item.set(item);
    void this.loadImpact(item);
    if (!item.custodiaId) void this.listRecipients();
    else if (!item.responsableNombre) {
      this.stale.set(true);
      this.error.set(
        'No se pudo identificar al responsable de la entrega. Actualice los datos del activo.',
      );
    }
  }
  private current(item: InventoryItem) {
    return (
      this.item() === item &&
      this.auth.can('activos', 'ver') &&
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
  async listRecipients() {
    const item = this.item();
    if (
      !item ||
      (item.custodiaId && !this.transferring()) ||
      !this.current(item) ||
      this.stale() ||
      this.searching() ||
      this.saving()
    )
      return;
    this.error.set('');
    this.searched.set(false);
    this.searching.set(true);
    try {
      const { items } = await this.withSession(
        () => this.gateway.recipients(item.id, this.physical()),
        () => this.current(item),
      );
      if (this.current(item)) {
        this.options.set(items);
        this.searched.set(true);
      }
    } catch (error) {
      if (this.current(item)) await this.failed(error);
    } finally {
      if (this.current(item)) this.searching.set(false);
    }
  }
  choose(id: string) {
    this.reviewed.set(false);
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
      this.reviewed.set(false);
      this.options.set([]);
      this.selected.set(null);
      this.error.set(
        this.physical()
          ? 'Revise el destino y su campus. Cierre y vuelva a confirmar con los datos actuales.'
          : 'El activo, el destinatario o su acceso cambiaron. Cierre y actualice los datos.',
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
      (item.custodiaId && !item.responsableNombre) ||
      this.checking() ||
      (this.reviewRequired() && !this.reviewed()) ||
      ((!item.custodiaId || this.transferring()) &&
        (!person || (item.asignado === null && !this.confirmed())))
    )
      return false;
    this.saving.set(true);
    this.error.set('');
    try {
      const common = {
        ...(this.impact() ? { revisionVisita: this.impact()!.token } : {}),
        ...(this.reviewed() ? { revisado: true } : {}),
        id: item.id,
        expectedVersion: item.version,
        solicitudId: this.requestId,
      };
      const operation = item.custodiaId
        ? this.transferring()
          ? {
              operation: 'transfer' as const,
              custodyId: item.custodiaId,
              recipientId: person!.id,
              ...(this.physical()
                ? { destination: 'area' as const, revisionDestino: person!.revisionDestino }
                : {}),
            }
          : { operation: 'return' as const, custodyId: item.custodiaId }
        : {
            operation: 'assign' as const,
            recipientId: person!.id,
            ...(this.physical()
              ? { destination: 'area' as const, revisionDestino: person!.revisionDestino }
              : {}),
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
