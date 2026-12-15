import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
  validInvitationId,
  type InvitationOptions,
  type InvitationRequest,
  type InvitationView,
} from '../../../../functions/src/maintenance-invitation';
import { validVisitDate } from '../../../../functions/src/maintenance-schedule';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ScheduleGateway } from './schedule.gateway';

const unavailable =
  'Invitación no disponible. Abre el correo más reciente con la cuenta que tiene el equipo asignado.';
@Injectable()
export class InvitationFacade {
  private readonly gateway = inject(ScheduleGateway);
  private readonly session = inject(SessionScope);
  private readonly auth = inject(AuthFacade);
  private id = '';
  private revision = 0;
  private query = 0;
  readonly view = signal<InvitationView | null>(null);
  readonly dialog = signal<'accept' | 'move' | null>(null);
  readonly date = signal('');
  readonly slot = signal('');
  readonly options = signal<InvitationOptions | null>(null);
  readonly busy = signal(false);
  readonly checking = signal(false);
  readonly error = signal('');
  readonly canRetry = computed(() => !!this.error() && this.error() !== unavailable);
  readonly ready = computed(() => {
    if (this.busy() || !this.view() || this.view()?.respuesta) return false;
    if (this.dialog() === 'accept') return true;
    const hours = this.options();
    return (
      !!hours &&
      !this.checking() &&
      this.dialog() === 'move' &&
      (hours.revision ? hours.franjas.includes(this.slot()) : this.view()?.fecha !== this.date())
    );
  });
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.reset()));
    destroy.onDestroy(() => this.reset());
  }
  private reset() {
    this.id = '';
    this.revision++;
    this.view.set(null);
    this.busy.set(false);
    this.close();
  }
  close() {
    this.query++;
    this.dialog.set(null);
    this.date.set('');
    this.slot.set('');
    this.options.set(null);
    this.checking.set(false);
    this.error.set('');
  }
  open(action: 'accept' | 'move') {
    if (!this.view() || this.view()?.respuesta || this.busy()) return;
    this.close();
    this.dialog.set(action);
  }
  load(id: string) {
    this.reset();
    if (!validInvitationId(id)) {
      this.error.set(unavailable);
      return;
    }
    this.id = id;
    void this.request({ operation: 'viewInvitation', invitacionId: id });
  }
  refresh() {
    if (this.id && !this.busy())
      void this.request({ operation: 'viewInvitation', invitacionId: this.id });
  }
  async chooseDate(fecha: string) {
    if (this.busy() || this.dialog() !== 'move') return;
    const ticket = ++this.query;
    this.date.set(fecha);
    this.slot.set('');
    this.error.set('');
    this.options.set(null);
    this.checking.set(false);
    if (!fecha) return;
    if (!validVisitDate(fecha) || fecha < (this.view()?.hoy ?? '')) {
      this.error.set('Elige una fecha futura.');
      return;
    }
    this.checking.set(true);
    try {
      const result = await this.gateway.invitationSlots(this.id, fecha);
      if (ticket === this.query) this.options.set(result);
    } catch (e) {
      if (ticket === this.query) this.fail(e);
    } finally {
      if (ticket === this.query) this.checking.set(false);
    }
  }
  async confirm() {
    if (!this.ready()) return;
    const invitacionId = this.id;
    if (this.dialog() === 'accept')
      return this.request({ operation: 'acceptInvitation', invitacionId });
    const revision = this.options()?.revision;
    return this.request({
      operation: 'moveInvitation',
      invitacionId,
      fecha: this.date(),
      ...(revision ? { franja: this.slot(), revisionHorario: revision } : {}),
    });
  }
  private async request(input: Exclude<InvitationRequest, { operation: 'invitationSlots' }>) {
    const ticket = ++this.revision;
    this.busy.set(true);
    this.error.set('');
    try {
      const view = await this.gateway.invitation(input);
      if (ticket !== this.revision) return;
      if (view.respuesta || input.operation !== 'viewInvitation') this.close();
      this.view.set(view);
    } catch (e) {
      if (ticket === this.revision) this.fail(e);
    } finally {
      if (ticket === this.revision) this.busy.set(false);
    }
  }
  private fail(error: unknown) {
    const code = (error as { code?: string })?.code?.split('/').pop();
    if (code === 'resource-exhausted' || code === 'aborted' || code === 'invalid-argument') {
      this.options.set(null);
      this.slot.set('');
      this.error.set(
        code === 'invalid-argument'
          ? 'Elige otra fecha futura.'
          : 'El horario o el cupo cambió. Consulta de nuevo antes de confirmar.',
      );
      return;
    }
    this.close();
    this.view.set(null);
    this.error.set(
      code === 'already-exists'
        ? 'Ya se registró una respuesta. Actualiza para consultar la visita.'
        : ['permission-denied', 'unauthenticated', 'not-found'].includes(code ?? '')
          ? unavailable
          : 'No se pudo verificar la cita. Actualiza para comprobar su estado.',
    );
    void this.auth.revalidatePermissionDenial(error);
  }
}
