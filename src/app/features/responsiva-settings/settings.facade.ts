import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  newTemplate,
  seriesChange,
  templateProblem,
  type Template,
} from '../../../../functions/src/responsiva-template';
import { SettingsGateway, type Settings } from './settings.gateway';

@Injectable()
export class SettingsFacade {
  private readonly auth = inject(AuthFacade);
  private readonly scope = inject(SessionScope);
  private readonly gateway = inject(SettingsGateway);
  private request = 0;
  readonly state = signal<Settings | null>(null);
  readonly editing = signal<Template | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly confirm = signal(false);
  readonly review = signal(false);
  readonly changedSeries = computed(() => {
    const t = this.editing();
    return !!t && seriesChange(t.serie, this.state()?.serie ?? null);
  });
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
        this.review.set(false);
      }
    } finally {
      if (current()) this.busy.set(false);
    }
  }
  load(page = 1) {
    return this.run(async (current) => {
      const result = await this.gateway.read(page);
      if (current()) this.state.set(result);
    });
  }
  open(template?: Template) {
    const state = this.state();
    if (!state || this.busy()) return;
    this.message.set('');
    this.error.set('');
    this.confirm.set(false);
    this.review.set(false);
    const draft = structuredClone(template ?? state.borrador ?? state.publicada ?? newTemplate());
    if (state.serie && !template && !state.borrador) draft.serie = structuredClone(state.serie);
    this.editing.set(draft);
  }
  restore(version: number) {
    return this.run(async (current) => {
      const result = await this.gateway.version(version);
      if (!current()) return;
      const template = result.plantilla;
      template.serie = this.state()?.serie ?? newTemplate().serie;
      this.confirm.set(false);
      this.review.set(false);
      this.message.set('');
      this.editing.set(template);
    });
  }
  close() {
    this.editing.set(null);
    this.confirm.set(false);
    this.review.set(false);
    this.error.set('');
  }
  update(patch: Partial<Template>) {
    if (this.busy() || this.review()) return;
    if (patch.serie) this.confirm.set(false);
    this.error.set('');
    this.editing.update((t) => (t ? { ...t, ...patch } : null));
  }
  async save(publish: boolean) {
    const t = this.editing(),
      s = this.state();
    if (!t || !s || this.busy()) return;
    const problem = templateProblem(t, publish);
    if (problem) {
      this.error.set(problem);
      return;
    }
    if (publish && !this.review()) {
      this.error.set('');
      this.review.set(true);
      return;
    }
    if (publish && this.changedSeries() && !this.confirm()) {
      this.error.set('Confirme la serie antes de publicar.');
      return;
    }
    await this.run(async (current) => {
      const saved = await this.gateway.save(t, s.revision, publish, this.confirm());
      if (!current()) return;
      this.close();
      this.state.set(null);
      this.message.set(
        publish
          ? 'Se publicó la versión ' + saved.version + '.'
          : 'Borrador guardado. La versión publicada no cambió.',
      );
      const result = await this.gateway.read(1);
      if (current()) this.state.set(result);
    });
  }
}
