import { interval, type AvailableHours } from '../../../../functions/src/maintenance-hours';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import {
  type NoticeStatus,
  ScheduleCandidate,
  validVisitDate,
} from '../../../../functions/src/maintenance-schedule';
import { deliveryDay } from '../../../../functions/src/responsiva-confirmation';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ScheduleGateway } from './schedule.gateway';

const noticeLabels: Record<NoticeStatus, string> = {
  simulado: 'Correo simulado. No se envió.',
  sin_custodio: 'Sin custodio. No se envió correo.',
  sin_destinatario: 'Sin destinatario activo con correo institucional válido. No se envió correo.',
  deshabilitado: 'Envío de correo deshabilitado.',
  procesando: 'Aviso en proceso.',
  aceptado: 'Aviso aceptado por el servicio de correo.',
  fallido: 'El servicio rechazó el aviso. La visita se conservó.',
  incierto: 'Envío sin confirmar. La visita se conservó.',
  sin_registro: 'Sin registro del aviso.',
};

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
  readonly confirmed = signal<{ placa: string; aviso: string }[]>([]);
  readonly failures = signal<string[]>([]);
  readonly date = signal('');
  readonly slot = signal('');
  readonly hours = signal<AvailableHours | null>(null);
  readonly loadingHours = signal(false);
  readonly hoursError = signal('');
  private check = 0;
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
    this.resetHours();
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
    if (this.busy()) return;
    this.resetHours();
    if ((mode === 'programar' ? this.free() : this.booked()).length) this.dialog.set(mode);
  }
  close() {
    if (!this.busy()) {
      this.dialog.set(null);
      this.resetHours();
    }
  }
  private resetHours() {
    this.check++;
    this.hours.set(null);
    this.loadingHours.set(false);
    this.hoursError.set('');
    this.slot.set('');
    this.date.set('');
  }
  validDate(date: string) {
    return validVisitDate(date) && date >= deliveryDay(new Date());
  }
  async chooseDate(date: string) {
    if (this.busy() || !this.scope() || !this.dialog()) return;
    this.resetHours();
    this.date.set(date);
    if (!this.validDate(date)) return;
    const check = this.check,
      current = this.capture();
    this.loadingHours.set(true);
    try {
      const hours = await this.gateway.availability(date);
      if (check === this.check && current()) this.hours.set(hours);
    } catch (error) {
      if (check !== this.check || !current()) return;
      this.hoursError.set('No se pudo consultar la disponibilidad.');
      await this.auth.revalidatePermissionDenial(error);
    } finally {
      if (check === this.check && current()) this.loadingHours.set(false);
    }
  }
  readonly unchanged = computed(() =>
    this.targets().some(
      (row) => row.visita?.fecha === this.date() && (row.visita?.franja ?? '') === this.slot(),
    ),
  );
  readonly ready = computed(() => {
    const hours = this.hours();
    if (!hours || this.unchanged() || !this.targets().length) return false;
    if (!hours.revision) return true;
    return hours.franjas.some(
      (r) => interval(r) === this.slot() && !r.pasada && r.disponibles >= this.targets().length,
    );
  });
  async save(date: string) {
    if (
      this.busy() ||
      !this.scope() ||
      !this.dialog() ||
      !this.validDate(date) ||
      date !== this.date() ||
      !this.ready()
    )
      return;
    const current = this.capture(),
      targets = this.targets(),
      franja = this.slot(),
      revisionHorario = this.hours()!.revision;
    const notifications = new Map<string, NoticeStatus>(),
      updated = new Map<string, ScheduleCandidate>(),
      stale = new Set<string>(),
      failed: string[] = [];
    this.busy.set(true);
    this.failures.set([]);
    this.notice.set('');
    this.confirmed.set([]);
    const write = async (row: ScheduleCandidate) => {
      const key = JSON.stringify([
        date,
        franja,
        revisionHorario,
        row.areaId,
        row.visita?.id,
        row.visita?.version,
      ]);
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
          ...(franja ? { franja, revisionHorario } : {}),
          solicitudId: token.uuid,
          visitaId: row.visita?.id ?? null,
          version: row.visita?.version ?? 0,
        });
        const { avisoCorreo, ...equipment } = saved;
        notifications.set(row.id, avisoCorreo);
        updated.set(row.id, { ...row, ...equipment });
      } catch (error) {
        if (!current()) return;
        const code = (error as { code?: string })?.code;
        if (code === 'functions/resource-exhausted' || code === 'functions/aborted') {
          failed.push(
            row.placa + ' · La disponibilidad cambió. Elija otra franja o consulte de nuevo.',
          );
        } else if (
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
      this.confirmed.set(
        targets
          .filter((row) => updated.has(row.id))
          .map((row) => ({
            placa: row.placa,
            aviso: noticeLabels[notifications.get(row.id) ?? 'sin_registro'],
          })),
      );
      this.failures.set(failed);
      this.dialog.set(null);
      this.resetHours();
    } finally {
      if (current()) this.busy.set(false);
    }
  }
}
