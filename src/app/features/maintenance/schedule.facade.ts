import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import type { ScheduleEquipment } from '../../../../functions/src/maintenance-schedule';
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
      ? JSON.stringify([user.uid, user.rol, [...(user.areaIds ?? [])].sort()])
      : '';
  });
  readonly equipment = signal<ScheduleEquipment | null>(null);
  readonly busy = signal(false);
  readonly editing = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  private revision = 0;
  private requestId = '';
  private attemptedDate = '';
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.reset()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('mantenimientos', (change) => {
        if (change.action === 'programar' && !change.allowed) this.reset();
      }),
    );
    destroy.onDestroy(() => this.reset());
    let previous = this.scope();
    effect(() => {
      const scope = this.scope();
      if (previous !== scope) {
        previous = scope;
        untracked(() => this.reset());
      }
    });
  }
  reset() {
    this.revision++;
    this.equipment.set(null);
    this.busy.set(false);
    this.editing.set(false);
    this.error.set('');
    this.notice.set('');
  }
  private capture() {
    const revision = ++this.revision,
      scope = this.scope(),
      cap = this.session.captureCapability('mantenimientos', 'programar');
    return () =>
      Boolean(scope) &&
      scope === this.scope() &&
      revision === this.revision &&
      this.session.isCapabilityCurrent(cap);
  }
  async lookup(plate: string) {
    this.reset();
    if (!plate.trim() || !this.scope()) return;
    const current = this.capture();
    this.busy.set(true);
    try {
      const item = await this.gateway.request({ operation: 'lookup', placa: plate.trim() });
      if (current()) this.equipment.set(item);
    } catch (e) {
      if (current()) {
        this.error.set(this.message(e));
        await this.auth.revalidatePermissionDenial(e);
      }
    } finally {
      if (current()) this.busy.set(false);
    }
  }
  open() {
    if (!this.equipment() || this.busy() || !this.scope()) return;
    this.requestId = crypto.randomUUID();
    this.attemptedDate = '';
    this.error.set('');
    this.notice.set('');
    this.editing.set(true);
  }
  close() {
    if (!this.busy()) {
      this.editing.set(false);
      this.error.set('');
    }
  }
  async save(fecha: string) {
    const item = this.equipment();
    if (!item || !this.editing() || this.busy() || !this.scope()) return;
    if (this.attemptedDate && fecha !== this.attemptedDate) this.requestId = crypto.randomUUID();
    this.attemptedDate = fecha;
    const current = this.capture();
    this.busy.set(true);
    this.error.set('');
    try {
      const updated = await this.gateway.request({
        operation: 'save',
        activoId: item.id,
        visitaId: item.visita?.id ?? null,
        version: item.visita?.version ?? 0,
        fecha,
        solicitudId: this.requestId,
      });
      if (current()) {
        this.equipment.set(updated);
        this.editing.set(false);
        this.notice.set(item.visita ? 'Visita reprogramada.' : 'Visita programada.');
      }
    } catch (e) {
      if (current()) {
        const code = (e as { code?: string })?.code;
        if (
          [
            'functions/failed-precondition',
            'functions/not-found',
            'functions/permission-denied',
          ].includes(code ?? '')
        ) {
          this.equipment.set(null);
          this.editing.set(false);
        }
        this.error.set(this.message(e));
        await this.auth.revalidatePermissionDenial(e);
      }
    } finally {
      if (current()) this.busy.set(false);
    }
  }
  private message(error: unknown) {
    switch ((error as { code?: string })?.code) {
      case 'functions/not-found':
        return 'Equipo no disponible para mantenimiento. Revise la placa.';
      case 'functions/permission-denied':
        return 'Su perfil ya no permite programar esta visita.';
      case 'functions/failed-precondition':
        return 'Vuelva a consultar el equipo para actualizar su agenda. Si el problema persiste, contacte a Sistemas.';
      case 'functions/invalid-argument':
        return 'Revise la placa y seleccione una fecha válida y distinta de la anterior.';
      default:
        return 'No se pudo completar la solicitud. Intente de nuevo.';
    }
  }
}
