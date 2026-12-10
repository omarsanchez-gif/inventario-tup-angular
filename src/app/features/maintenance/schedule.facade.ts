import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { ScheduleCandidate, validVisitDate } from '../../../../functions/src/maintenance-schedule';
import { deliveryDay } from '../../../../functions/src/responsiva-confirmation';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ScheduleGateway } from './schedule.gateway';

@Injectable()
export class ScheduleFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(ScheduleGateway);
  private readonly scope = computed(() => {
    const user = this.auth.user();
    return user && this.auth.can('mantenimientos', 'programar')
      ? JSON.stringify([
          this.session.generation(),
          user.uid,
          user.rol,
          [...(user.areaIds ?? [])].sort(),
        ])
      : '';
  });
  readonly items = signal<ScheduleCandidate[]>([]);
  readonly selected = signal<ReadonlySet<string>>(new Set());
  readonly chosen = computed(() => this.items().filter((item) => this.selected().has(item.id)));
  readonly free = computed(() => this.chosen().filter((item) => !item.visita));
  readonly booked = computed(() => this.chosen().filter((item) => item.visita));
  readonly dialog = signal<'programar' | 'reprogramar' | null>(null);
  readonly targets = computed(() => (this.dialog() === 'programar' ? this.free() : this.booked()));
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly confirmed = signal<string[]>([]);
  readonly failures = signal<string[]>([]);
  private revision = 0;
  private readonly tokens = new Map<string, { key: string; uuid: string }>();
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('mantenimientos', (change) => {
        if (change.action === 'programar' && !change.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const scope = this.scope();
      untracked(() => {
        this.clear();
        if (scope) void this.refresh();
      });
    });
  }
  private clear() {
    this.revision++;
    this.items.set([]);
    this.selected.set(new Set());
    this.tokens.clear();
    this.busy.set(false);
    this.dialog.set(null);
    this.error.set('');
    this.notice.set('');
    this.confirmed.set([]);
    this.failures.set([]);
  }
  private capture() {
    const revision = this.revision,
      scope = this.scope(),
      cap = this.session.captureCapability('mantenimientos', 'programar');
    return () =>
      Boolean(scope) &&
      revision === this.revision &&
      scope === this.scope() &&
      this.session.isCapabilityCurrent(cap);
  }
  async refresh() {
    if (this.busy() || this.dialog() || !this.scope()) return;
    const current = this.capture();
    this.busy.set(true);
    this.error.set('');
    try {
      const items = await this.gateway.candidates();
      if (current()) {
        const old = new Map(this.chosen().map((row) => [row.id, row]));
        const retained = items.filter((row) => {
          const prior = old.get(row.id);
          return (
            prior &&
            prior.areaId === row.areaId &&
            prior.visita?.id === row.visita?.id &&
            prior.visita?.version === row.visita?.version
          );
        });
        this.selected.set(new Set(retained.map((row) => row.id)));
        this.items.set(items);
      }
    } catch (error) {
      if (current()) {
        this.items.set([]);
        this.selected.set(new Set());
        this.error.set('No se pudieron consultar los equipos. Vuelva a actualizar la lista.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.busy.set(false);
    }
  }
  select(ids: string[], checked: boolean) {
    if (this.busy() || this.dialog()) return;
    const next = new Set(this.selected());
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    this.selected.set(next);
  }
  open(mode: 'programar' | 'reprogramar') {
    if (!this.busy() && (mode === 'programar' ? this.free() : this.booked()).length)
      this.dialog.set(mode);
  }
  close() {
    if (!this.busy()) this.dialog.set(null);
  }
  validDate(date: string) {
    return (
      validVisitDate(date) &&
      date >= deliveryDay(new Date()) &&
      this.targets().every((row) => row.visita?.fecha !== date)
    );
  }
  async save(date: string) {
    if (this.busy() || !this.scope() || !this.dialog() || !this.validDate(date)) return;
    const current = this.capture(),
      targets = this.targets();
    const updated = new Map<string, ScheduleCandidate>(),
      stale = new Set<string>(),
      failed: string[] = [];
    this.busy.set(true);
    this.failures.set([]);
    this.notice.set('');
    this.confirmed.set([]);
    const write = async (row: ScheduleCandidate) => {
      const key = JSON.stringify([date, row.areaId, row.visita?.id, row.visita?.version]);
      let token = this.tokens.get(row.id);
      if (token?.key !== key) {
        token = { key, uuid: crypto.randomUUID() };
        this.tokens.set(row.id, token);
      }
      try {
        const saved = await this.gateway.save({
          operation: 'save',
          activoId: row.id,
          areaId: row.areaId,
          fecha: date,
          solicitudId: token.uuid,
          visitaId: row.visita?.id ?? null,
          version: row.visita?.version ?? 0,
        });
        updated.set(row.id, { ...row, ...saved });
      } catch (error) {
        if (!current()) return;
        const code = (error as { code?: string })?.code;
        if (
          [
            'functions/not-found',
            'functions/permission-denied',
            'functions/failed-precondition',
          ].includes(code ?? '')
        ) {
          stale.add(row.id);
          failed.push(row.placa + ' · El equipo o la agenda cambió. Actualice la lista.');
        } else
          failed.push(
            row.placa + ' · Pendiente de confirmar. Puede reintentar con la misma fecha.',
          );
        await this.auth.revalidatePermissionDenial(error);
      }
    };
    try {
      for (let i = 0; i < targets.length && current(); i += 3)
        await Promise.all(targets.slice(i, i + 3).map(write));
      if (!current()) return;
      this.items.update((rows) =>
        rows.filter((row) => !stale.has(row.id)).map((row) => updated.get(row.id) ?? row),
      );
      this.selected.update(
        (ids) => new Set([...ids].filter((id) => !updated.has(id) && !stale.has(id))),
      );
      for (const id of [...updated.keys(), ...stale]) this.tokens.delete(id);
      this.notice.set('Visitas confirmadas: ' + updated.size + ' de ' + targets.length + '.');
      this.confirmed.set(targets.filter((row) => updated.has(row.id)).map((row) => row.placa));
      this.failures.set(failed);
      this.dialog.set(null);
    } finally {
      if (current()) this.busy.set(false);
    }
  }
}
