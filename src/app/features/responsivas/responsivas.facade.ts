import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ResponsivasGateway, type Detail, type Filters, type Results } from './responsivas.gateway';

const empty: Filters = { search: '', areaId: '', categoriaId: '', desde: '', hasta: '' };

@Injectable()
export class ResponsivasFacade {
  private readonly gateway = inject(ResponsivasGateway);
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly scope = computed(() => {
    const user = this.auth.user();
    return user && this.auth.can('responsivas', 'ver')
      ? JSON.stringify([user.uid, user.rol, user.areaIds])
      : '';
  });
  private sequence = 0;
  private timer?: ReturnType<typeof setTimeout>;
  readonly filters = signal(empty);
  readonly results = signal<Results | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly selected = signal('');
  readonly detail = signal<Detail | null>(null);
  readonly detailError = signal(false);
  readonly filtered = computed(() => Object.values(this.filters()).some(Boolean));

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('responsivas', (change) => {
        if (change.action === 'ver' && !change.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const scope = this.scope();
      untracked(() => {
        this.clear();
        if (scope) void this.list();
      });
    });
  }
  private clear() {
    this.close();
    this.filters.set(empty);
    this.loading.set(false);
    this.error.set('');
    this.results.set(null);
  }
  close() {
    clearTimeout(this.timer);
    this.sequence++;
    this.selected.set('');
    this.detail.set(null);
    this.detailError.set(false);
  }
  private currentRequest() {
    const id = ++this.sequence;
    const scope = this.scope();
    const context = this.session.captureCapability('responsivas', 'ver');
    return () =>
      id === this.sequence &&
      !!scope &&
      this.scope() === scope &&
      this.session.isCapabilityCurrent(context);
  }
  change(filter: Partial<Filters>, debounce = false) {
    this.close();
    this.filters.update((f) => ({ ...f, ...filter }));
    if (debounce) {
      this.loading.set(true);
      this.error.set('');
      this.timer = setTimeout(() => void this.list(), 300);
    } else void this.list();
  }
  reset() {
    this.change(empty);
  }
  refresh() {
    if (!this.scope()) return;
    if (this.selected()) void this.open(this.selected());
    else void this.list(this.results()?.page ?? 1);
  }
  async list(page = 1) {
    this.close();
    if (!this.scope()) return;
    const filters = this.filters();
    if (filters.desde && filters.hasta && filters.desde > filters.hasta) {
      this.error.set('La fecha inicial debe ser anterior o igual a la final.');
      this.loading.set(false);
      return;
    }
    const current = this.currentRequest();
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.list(filters, page);
      if (current()) this.results.set(result);
    } catch (error) {
      if (current()) {
        this.results.set(null);
        this.error.set('No se pudieron consultar las responsivas.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  async open(id: string) {
    if (!this.scope()) return;
    this.selected.set(id);
    this.detail.set(null);
    this.detailError.set(false);
    const current = this.currentRequest();
    try {
      const detail = await this.gateway.detail(id);
      if (current()) this.detail.set(detail);
    } catch (error) {
      if (current()) {
        this.detailError.set(true);
        await this.auth.revalidatePermissionDenial(error);
      }
    }
  }
}
