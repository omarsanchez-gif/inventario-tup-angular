import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import type { VisitFilters, VisitList } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceGateway } from './general.gateway';
const initial: VisitFilters = { page: 1, search: '', areaId: '' };
@Injectable()
export class GeneralMaintenanceFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(GeneralMaintenanceGateway);
  private readonly scope = computed(() => {
    const user = this.auth.user();
    return user && this.auth.can('mantenimientos', 'ver')
      ? JSON.stringify([
          this.session.generation(),
          user.uid,
          user.rol,
          [...(user.areaIds ?? [])].sort(),
        ])
      : '';
  });
  readonly canSchedule = computed(
    () => !!this.scope() && this.auth.can('mantenimientos', 'programar'),
  );
  readonly filters = signal(initial);
  readonly result = signal<VisitList | null>(null);
  readonly areas = signal<VisitList['areas']>([]);
  readonly missingSelectedArea = computed(() => {
    const selected = this.filters().areaId;
    return selected && !this.areas().some((area) => area.id === selected);
  });
  readonly loading = signal(false);
  readonly error = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  private sequence = 0;
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('mantenimientos', (c) => {
        if (c.action === 'ver' && !c.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const scope = this.scope();
      untracked(() => {
        this.clear();
        this.filters.set(initial);
        if (scope) this.refresh();
      });
    });
  }
  private clear() {
    clearTimeout(this.timer);
    this.sequence++;
    this.result.set(null);
    this.areas.set([]);
    this.error.set('');
    this.loading.set(false);
  }
  change(patch: Partial<VisitFilters>, typing = false) {
    this.filters.update((f) => ({ ...f, page: 1, ...patch }));
    this.refresh(typing);
  }
  refresh(typing = false) {
    const scope = this.scope();
    if (!scope) return;
    clearTimeout(this.timer);
    const sequence = ++this.sequence;
    const capability = this.session.captureCapability('mantenimientos', 'ver');
    const current = () =>
      sequence === this.sequence &&
      scope === this.scope() &&
      this.session.isCapabilityCurrent(capability);
    const filters = this.filters();
    this.result.set(null);
    this.loading.set(true);
    this.error.set('');
    const read = async () => {
      try {
        const result = await this.gateway.list(filters);
        if (current()) {
          this.areas.set(result.areas);
          this.result.set(result);
        }
      } catch (error) {
        if (current()) {
          this.areas.set([]);
          this.error.set('No se pudo consultar la agenda de mantenimiento.');
          await this.auth.revalidatePermissionDenial(error);
        }
      } finally {
        if (current()) this.loading.set(false);
      }
    };
    if (typing) this.timer = setTimeout(() => void read(), 250);
    else void read();
  }
}
