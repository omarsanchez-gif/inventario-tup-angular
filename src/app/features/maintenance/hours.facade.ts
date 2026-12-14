import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  hoursProblem,
  type WeeklyHours,
  type WindowHours,
} from '../../../../functions/src/maintenance-hours';
import { ScheduleGateway } from './schedule.gateway';

@Injectable()
export class HoursFacade {
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private readonly gateway = inject(ScheduleGateway);
  private request = 0;
  readonly state = signal<WeeklyHours | null>(null);
  readonly day = signal<number | null>(null);
  readonly draft = signal<WindowHours[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.scope.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.scope.registerAdminAccessListener((allowed) => {
        if (!allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    void this.load();
  }
  private clear() {
    this.request++;
    this.state.set(null);
    this.busy.set(false);
    this.message.set('');
    this.close();
  }
  private async run(task: (current: () => boolean) => Promise<void>) {
    if (this.busy() || this.auth.role() !== 'admin') return;
    const id = ++this.request,
      context = this.scope.captureAdminAccess();
    const current = () =>
      id === this.request &&
      this.scope.isAdminAccessCurrent(context) &&
      this.auth.role() === 'admin';
    this.busy.set(true);
    this.error.set('');
    try {
      await task(current);
    } catch (e) {
      if (!current()) return;
      const error = e as { code?: string; message?: string };
      if (['functions/permission-denied', 'functions/unauthenticated'].includes(error.code ?? '')) {
        this.clear();
        await this.auth.revalidatePermissionDenial(e);
      } else {
        this.error.set(
          [
            'functions/aborted',
            'functions/invalid-argument',
            'functions/failed-precondition',
          ].includes(error.code ?? '') && error.message
            ? error.message
            : 'No se pudo completar la operación. Actualice la configuración y vuelva a intentarlo.',
        );
        if (error.code === 'functions/aborted') {
          this.state.set(null);
          this.day.set(null);
          this.draft.set([]);
        }
      }
    } finally {
      if (current()) this.busy.set(false);
    }
  }
  load() {
    return this.run(async (current) => {
      const result = await this.gateway.hours({ operation: 'readHours' });
      if (current()) this.state.set(result);
    });
  }
  open(day: number) {
    const state = this.state();
    if (!state || this.busy()) return;
    this.error.set('');
    this.message.set('');
    this.day.set(day);
    this.draft.set(state.franjas.filter((row) => row.dia === day));
    if (!this.draft().length) this.add();
  }
  add() {
    const dia = this.day();
    if (dia && !this.busy())
      this.draft.update((rows) => [...rows, { dia, inicio: '', fin: '', cupo: 1 }]);
  }
  change(index: number, patch: Partial<WindowHours>) {
    if (this.busy()) return;
    this.error.set('');
    this.draft.update((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }
  remove(index: number) {
    if (this.busy()) return;
    this.error.set('');
    this.draft.update((rows) => rows.filter((_, i) => i !== index));
  }
  close() {
    this.day.set(null);
    this.draft.set([]);
    this.error.set('');
  }
  async save() {
    const state = this.state(),
      day = this.day();
    if (!state || !day || this.busy()) return;
    const franjas = [...state.franjas.filter((row) => row.dia !== day), ...this.draft()];
    const problem = hoursProblem(franjas);
    if (problem) {
      this.error.set(problem);
      return;
    }
    await this.run(async (current) => {
      const next = await this.gateway.hours({
        operation: 'saveHours',
        revision: state.revision,
        franjas,
      });
      if (!current()) return;
      this.state.set(next);
      this.close();
      this.message.set('Horario semanal guardado. Las visitas programadas conservan su horario.');
    });
  }
}
