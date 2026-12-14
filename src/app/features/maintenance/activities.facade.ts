import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  activities,
  normalizeAnswers,
  type ActivityRecord,
  type ActivityAnswer,
  type ActivityId,
} from '../../../../functions/src/maintenance-activities';
import type { VisitRow } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceGateway } from './general.gateway';
@Injectable()
export class ActivitiesFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(GeneralMaintenanceGateway);
  readonly allowed = computed(
    () => this.auth.can('mantenimientos', 'ver') && this.auth.can('mantenimientos', 'registrar'),
  );
  private readonly scope = computed(() => {
    const user = this.auth.user();
    return this.allowed() && user
      ? JSON.stringify([
          this.session.generation(),
          user.uid,
          user.rol,
          [...(user.areaIds ?? [])].sort(),
        ])
      : '';
  });
  readonly pdfVisit = signal<VisitRow | null>(null);
  readonly pdf = signal<{ url: string; filename: string; version: number } | null>(null);
  readonly visit = signal<VisitRow | null>(null);
  readonly record = signal<ActivityRecord | null>(null);
  readonly definitions = computed(() => this.record()?.definiciones ?? activities);
  readonly draft = signal<ActivityAnswer[]>([]);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly needsRefresh = signal(false);
  readonly changed = computed(
    () =>
      this.record() !== null &&
      JSON.stringify(this.draft()) !== JSON.stringify(this.record()?.actividades),
  );
  readonly canSave = computed(
    () =>
      this.changed() &&
      normalizeAnswers(this.draft(), this.definitions()) !== null &&
      !this.saving(),
  );
  private generation = 0;
  private requestId = '';
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('mantenimientos', (change) => {
        if (!change.allowed && (change.action === 'ver' || change.action === 'registrar'))
          this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    let previous = this.scope();
    effect(() => {
      const next = this.scope();
      if (previous !== next) {
        previous = next;
        untracked(() => this.clear());
      }
    });
  }
  private clear() {
    this.generation++;
    this.pdfVisit.set(null);
    const file = this.pdf();
    if (file) URL.revokeObjectURL(file.url);
    this.pdf.set(null);
    this.visit.set(null);
    this.record.set(null);
    this.draft.set([]);
    this.requestId = '';
    this.saving.set(false);
    this.loading.set(false);
    this.error.set('');
    this.notice.set('');
    this.needsRefresh.set(false);
  }
  close() {
    if (!this.saving()) this.clear();
  }
  private capture() {
    const n = this.generation,
      scope = this.scope(),
      cap = this.session.captureCapability('mantenimientos', 'registrar');
    return () =>
      Boolean(scope) &&
      scope === this.scope() &&
      n === this.generation &&
      this.session.isCapabilityCurrent(cap);
  }
  async openPdf(row: VisitRow) {
    if (!this.scope() || this.saving()) return;
    this.clear();
    this.pdfVisit.set(row);
    this.loading.set(true);
    const current = this.capture();
    try {
      const data = await this.gateway.pdf({
        operation: 'visitPdf',
        visitaId: row.id,
        areaId: row.areaId,
        fecha: row.fecha,
        ...(row.franja ? { franja: row.franja } : {}),
      });
      if (!current()) return;
      const bytes = Uint8Array.from(atob(data.pdfBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      this.pdf.set({
        url,
        filename:
          'Mantenimiento-' + data.placa.replace(/[^A-Za-z0-9_-]/gu, '-') + '-' + row.fecha + '.pdf',
        version: data.plantillaVersion,
      });
    } catch (e) {
      if (!current()) return;
      const code = (e as { code?: string }).code;
      if (code === 'functions/failed-precondition') {
        this.clear();
        this.notice.set(
          'Revise la fecha de la visita y la versión de su plantilla antes de generar el PDF.',
        );
        this.needsRefresh.set(true);
      } else await this.failure(e);
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  async open(row: VisitRow) {
    if (!this.scope() || this.saving()) return;
    this.clear();
    this.visit.set(row);
    this.loading.set(true);
    const current = this.capture();
    try {
      const result = await this.gateway.activities({
        operation: 'readActivities',
        visitaId: row.id,
        areaId: row.areaId,
      });
      if (current()) {
        this.record.set(result);
        this.draft.set(result.actividades);
      }
    } catch (error) {
      if (current()) await this.failure(error);
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  change(id: ActivityId, patch: Partial<Pick<ActivityAnswer, 'estado' | 'observacion'>>) {
    if (this.saving() || !this.record()) return;
    this.draft.update((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    this.requestId = '';
    this.error.set('');
  }
  async save() {
    const row = this.visit(),
      record = this.record(),
      answers = normalizeAnswers(this.draft(), this.definitions());
    if (!row || !record || !answers || !this.canSave() || !this.scope()) return;
    const current = this.capture();
    this.saving.set(true);
    this.error.set('');
    this.requestId ||= crypto.randomUUID();
    try {
      await this.gateway.activities({
        operation: 'saveActivities',
        areaId: row.areaId,
        visitaId: row.id,
        versionActividades: record.versionActividades,
        solicitudId: this.requestId,
        actividades: answers,
      });
      if (current()) {
        this.clear();
        this.notice.set('Avances guardados para ' + row.placa + '.');
      }
    } catch (error) {
      if (current()) await this.failure(error);
    } finally {
      if (current()) this.saving.set(false);
    }
  }
  private async failure(error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === 'functions/permission-denied' || code === 'functions/not-found') {
      this.clear();
      this.needsRefresh.set(true);
      this.notice.set('La visita cambió de área o dejó de estar disponible para su perfil.');
    } else if (code === 'functions/failed-precondition') {
      this.record.set(null);
      this.draft.set([]);
      this.error.set('La visita cambió. Vuelva a consultar sus actividades antes de guardar.');
    } else this.error.set('No se pudo confirmar la operación. Puede reintentar.');
    await this.auth.revalidatePermissionDenial(error);
  }
}
