import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { noticeLabels } from './notice-labels';
import { GeneralMaintenanceGateway } from './general.gateway';
import { GeneralMaintenanceFacade } from './general.facade';
import type { VisitRow } from '../../../../functions/src/maintenance-overview';
import { deliveryDay } from '../../../../functions/src/responsiva-confirmation';
import { validVisitDate } from '../../../../functions/src/maintenance-schedule';
import { activities, type ActivityRecord } from '../../../../functions/src/maintenance-activities';
import {
  canConfirmAll,
  maxFindings,
  type ClosureDetails,
  type ClosureRequest,
} from '../../../../functions/src/maintenance-closure';

@Injectable()
export class ClosureFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(GeneralMaintenanceGateway);
  private readonly general = inject(GeneralMaintenanceFacade);
  readonly canEdit = computed(
    () => this.auth.can('mantenimientos', 'registrar') && this.auth.can('mantenimientos', 'ver'),
  );
  private readonly scope = computed(() => {
    const u = this.auth.user();
    return u && this.auth.can('mantenimientos', 'ver')
      ? JSON.stringify([
          this.session.generation(),
          u.uid,
          u.rol,
          [...(u.areaIds ?? [])].sort(),
          this.canEdit(),
        ])
      : '';
  });
  readonly row = signal<VisitRow | null>(null);
  readonly record = signal<ActivityRecord | null>(null);
  readonly detail = signal<ClosureDetails | null>(null);
  readonly emailStatus = computed(() => noticeLabels[this.detail()?.avisoCorreo ?? 'sin_registro']);
  readonly definitions = computed(() => this.record()?.definiciones ?? activities);
  readonly pending = computed(
    () => this.record()?.actividades.filter((a) => a.estado === 'pendiente').length ?? 0,
  );
  readonly quick = computed(() => {
    const record = this.record();
    return !!record && !this.detail() && canConfirmAll(record);
  });
  readonly confirmedAll = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly confirmation = signal<{ placa: string; fechaRealizada: string; correo: string } | null>(
    null,
  );
  readonly today = signal('');
  readonly date = signal('');
  readonly observations = signal('');
  readonly findings = signal<string[]>([]);
  readonly limit = maxFindings;
  readonly selected = signal<number | null>(null);
  readonly solution = signal('');
  readonly canClose = computed(
    () =>
      this.canEdit() &&
      !!this.record() &&
      !this.detail() &&
      (this.quick() ? this.confirmedAll() && this.findings().length === 0 : !this.pending()) &&
      !this.saving() &&
      validVisitDate(this.date()) &&
      this.date() <= this.today() &&
      this.date() >= '0001-01-01' &&
      this.findings().every((v) => v.trim().length > 0),
  );
  private sequence = 0;
  private retry?: { key: string; id: string };
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('mantenimientos', (c) => {
        if (!c.allowed && (c.action === 'ver' || c.action === 'registrar')) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    let prev = this.scope();
    effect(() => {
      const current = this.scope();
      if (prev !== current) {
        prev = current;
        untracked(() => this.clear());
      }
    });
  }
  private clear() {
    this.sequence++;
    this.row.set(null);
    this.record.set(null);
    this.detail.set(null);
    this.loading.set(false);
    this.saving.set(false);
    this.selected.set(null);
    this.solution.set('');
    this.confirmedAll.set(false);
    this.observations.set('');
    this.findings.set([]);
    this.notice.set('');
    this.confirmation.set(null);
    this.error.set('');
    this.retry = undefined;
  }
  dismiss() {
    if (!this.saving()) this.clear();
  }
  private guard(edit: boolean) {
    const generation = this.sequence,
      scope = this.scope(),
      cap = this.session.captureCapability('mantenimientos', edit ? 'registrar' : 'ver');
    return () =>
      !!scope &&
      this.scope() === scope &&
      this.sequence === generation &&
      this.session.isCapabilityCurrent(cap);
  }
  async open(row: VisitRow) {
    if (!this.scope() || this.saving() || (!row.cierre && !this.canEdit())) return;
    this.clear();
    this.row.set(row);
    this.loading.set(true);
    const current = this.guard(!row.cierre),
      target = { visitaId: row.id, areaId: row.areaId };
    try {
      if (row.cierre) {
        const details = await this.gateway.closure({ ...target, operation: 'readClosure' });
        if (current()) {
          this.record.set(details);
          this.detail.set(details);
        }
      } else {
        const record = await this.gateway.activities({ ...target, operation: 'readActivities' });
        if (current()) {
          this.record.set(record);
          this.today.set(deliveryDay(new Date()));
          this.date.set(this.today());
        }
      }
    } catch (e) {
      if (current()) await this.failure(e);
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  changeFinding(i: number, value: string | null) {
    if (this.saving() || this.quick()) return;
    const next = this.findings().slice();
    if (value === null) next.splice(i, 1);
    else if (i < this.limit) next[i] = value;
    this.findings.set(next);
  }
  select(i: number | null) {
    if (this.saving() || !this.canEdit()) return;
    this.solution.set('');
    this.selected.set(i);
    this.error.set('');
  }
  async submit() {
    const row = this.row(),
      record = this.record(),
      detail = this.detail(),
      indice = this.selected();
    if (!row || !record || !this.canEdit() || this.saving()) return;
    const target = { visitaId: row.id, areaId: row.areaId };
    let request: Exclude<ClosureRequest, { operation: 'readClosure' }>;
    if (detail) {
      if (indice === null || !this.solution().trim() || detail.hallazgos[indice]?.solucion !== null)
        return;
      request = {
        ...target,
        operation: 'resolveFinding',
        version: detail.version,
        indice,
        solucion: this.solution(),
        solicitudId: '',
      };
    } else {
      if (!this.canClose() || !row.version) return;
      request = {
        ...target,
        operation: 'closeVisit',
        version: row.version,
        versionActividades: record.versionActividades,
        ...(this.quick() ? { sinAnomalias: true as const } : {}),
        fechaRealizada: this.date(),
        observaciones: this.observations(),
        hallazgos: this.findings(),
        solicitudId: '',
      };
    }
    const key = JSON.stringify(request);
    if (this.retry?.key !== key) this.retry = { key, id: crypto.randomUUID() };
    request.solicitudId = this.retry.id;
    const current = this.guard(true);
    this.saving.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.closure(request);
      if (!current()) return;
      if (detail) {
        this.detail.set(result);
        this.record.set(result);
        this.selected.set(null);
        this.solution.set('');
        this.retry = undefined;
        this.notice.set('Hallazgo resuelto.');
      } else {
        this.clear();
        this.confirmation.set({
          placa: row.placa,
          fechaRealizada: result.fechaRealizada,
          correo: noticeLabels[result.avisoCorreo ?? 'sin_registro'],
        });
      }
      this.general.refresh();
    } catch (e) {
      if (current()) await this.failure(e);
    } finally {
      if (current()) this.saving.set(false);
    }
  }
  private async failure(e: unknown) {
    const code = (e as { code?: string })?.code;
    if (
      code === 'functions/failed-precondition' ||
      code === 'functions/not-found' ||
      code === 'functions/permission-denied'
    ) {
      this.clear();
      this.notice.set('La visita cambió o dejó de estar disponible. Revise la lista actualizada.');
      this.general.refresh();
    } else
      this.error.set(
        code === 'functions/invalid-argument'
          ? 'Revise la fecha y los textos ingresados.'
          : 'No se pudo confirmar la operación. Puede reintentar.',
      );
    await this.auth.revalidatePermissionDenial(e);
  }
}
