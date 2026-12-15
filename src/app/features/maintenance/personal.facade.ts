import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import type {
  PersonalVisitFilters,
  PersonalVisitList,
} from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceGateway } from './general.gateway';

const initial: PersonalVisitFilters = {
  operation: 'listMine',
  vista: 'programadas',
  search: '',
  page: 1,
};
@Injectable()
export class PersonalMaintenanceFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(GeneralMaintenanceGateway);
  private readonly owner = computed(() => {
    const user = this.auth.user();
    return user && this.auth.can('misMantenimientos', 'ver')
      ? JSON.stringify([this.session.generation(), user.uid, user.rol])
      : '';
  });
  readonly filters = signal(initial);
  readonly result = signal<PersonalVisitList | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  private sequence = 0;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('misMantenimientos', (change) => {
        if (change.action === 'ver' && !change.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const owner = this.owner();
      untracked(() => {
        this.clear();
        if (owner) this.refresh();
      });
    });
  }
  private clear() {
    this.sequence++;
    clearTimeout(this.timer);
    this.filters.set(initial);
    this.result.set(null);
    this.loading.set(false);
    this.error.set('');
  }
  change(patch: Partial<Omit<PersonalVisitFilters, 'operation'>>, typing = false) {
    this.filters.update((old) => ({ ...old, page: 1, ...patch }));
    this.refresh(typing);
  }
  refresh(typing = false) {
    const owner = this.owner();
    if (!owner) return;
    clearTimeout(this.timer);
    const seq = ++this.sequence,
      cap = this.session.captureCapability('misMantenimientos', 'ver');
    const current = () =>
      seq === this.sequence && owner === this.owner() && this.session.isCapabilityCurrent(cap);
    const filters = this.filters();
    this.result.set(null);
    this.error.set('');
    this.loading.set(true);
    const load = async () => {
      if (!current()) return;
      try {
        const result = await this.gateway.mine(filters);
        if (current()) this.result.set(result);
      } catch (error) {
        if (current()) {
          this.error.set('No se pudieron consultar sus mantenimientos.');
          await this.auth.revalidatePermissionDenial(error);
        }
      } finally {
        if (current()) this.loading.set(false);
      }
    };
    if (typing) this.timer = setTimeout(() => void load(), 250);
    else void load();
  }
}
