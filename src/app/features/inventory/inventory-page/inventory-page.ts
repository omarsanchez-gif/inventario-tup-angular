import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { AppDialog } from '../../../shared/ui/dialog/app-dialog';
import { MaintenanceHistory } from '../maintenance-history/maintenance-history';
import { InventoryCustodyFacade } from '../inventory-custody.facade';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { InventoryFormDialogComponent } from '../inventory-form-dialog/inventory-form-dialog.component';
import { AppIcon } from '../../../shared/ui/icon/app-icon';
import type { CreatedAsset, InventoryItem, InventoryDetail } from '../inventory.gateway';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthFacade } from '../../../core/auth/auth.facade';
import { InventoryFacade } from '../inventory.facade';
import { inventoryPageSize, type Cursor, type InventoryView } from '../inventory.gateway';
import { AppPagination } from '../../../shared/ui/pagination/app-pagination';

@Component({
  imports: [
    MaintenanceHistory,
    AppDialog,
    DatePipe,
    RouterLink,
    NgTemplateOutlet,
    InventoryFormDialogComponent,
    AppIcon,
    AppPagination,
  ],
  providers: [InventoryFacade, InventoryCustodyFacade],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'refresh(true)' },
})
export class InventoryPage {
  protected readonly inventory = inject(InventoryFacade);
  protected readonly custody = inject(InventoryCustodyFacade);
  protected readonly canReadDocuments = computed(
    () => !this.historical && this.auth.can('responsivas', 'ver'),
  );
  protected readonly canSchedule = computed(() => this.auth.can('mantenimientos', 'programar'));
  protected readonly canAssign = computed(() => this.auth.can('activos', 'asignar'));
  protected async saveCustody() {
    if (await this.custody.save()) {
      this.custody.close();
      void this.load();
    }
  }
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
  protected readonly editing = signal<InventoryItem | null>(null);
  protected canChangeCustody(item: InventoryItem) {
    return (
      this.canAssign() &&
      (Boolean(item.custodiaId) || (item.tipoEstado === 'deployable' && item.asignado !== true))
    );
  }
  protected currentCustody(item: InventoryDetail) {
    return item.historial.find((entry) => entry.id === item.custodiaId);
  }
  protected readonly canEdit = computed(() => this.auth.can('activos', 'editar'));
  protected editSaved(result: CreatedAsset) {
    this.editing.set(null);
    if (result.view === this.view) this.refresh();
    else
      void this.router.navigate([
        result.view === 'historico' ? '/activos/historico' : '/activos',
        'ficha',
        result.id,
      ]);
  }
  protected readonly creating = signal(false);
  protected readonly canCreate = computed(() => this.auth.can('activos', 'crear'));
  protected showCreated(asset: CreatedAsset) {
    this.creating.set(false);
    void this.router.navigate([
      asset.view === 'historico' ? '/activos/historico' : '/activos',
      'ficha',
      asset.id,
    ]);
  }
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  protected readonly id = computed(() => this.params().get('id'));
  protected readonly historical = this.route.snapshot.data['view'] === 'historico';
  protected readonly base = this.historical ? '/activos/historico' : '/activos';
  protected readonly view: InventoryView = this.historical ? 'historico' : 'activo';
  private readonly coverage = computed(() => {
    const u = this.auth.user();
    return JSON.stringify([
      u?.uid,
      u?.rol,
      u?.areaIds ?? [],
      this.auth.can('activos', 'ver'),
      this.canCreate(),
      this.canEdit(),
      this.canAssign(),
      this.canReadDocuments(),
    ]);
  });
  protected readonly search = signal('');
  protected readonly pageSize = inventoryPageSize;
  private timer?: ReturnType<typeof setTimeout>;
  protected setSearch(value: string) {
    this.search.set(value);
    clearTimeout(this.timer);
    this.inventory.clear(false);
    this.cursors.set([null]);
    this.timer = setTimeout(() => this.refresh(), 300);
  }
  protected readonly expanded = signal(false);
  protected readonly filters = signal<
    Partial<Record<'campusId' | 'categoriaId' | 'fabricanteId' | 'estado' | 'condicion', string>>
  >({});
  protected readonly selectedArea = signal('');
  protected readonly soloMantenimiento = signal(false);
  protected readonly activeCount = computed(
    () =>
      Object.keys(this.filters()).length +
      Number(!!this.search().trim()) +
      Number(!!this.selectedArea()) +
      Number(this.soloMantenimiento()),
  );
  protected readonly campuses = computed(() =>
    [
      ...new Map(
        this.inventory
          .areas()
          .filter((a) => a.campusId)
          .map((a) => [a.campusId, a.campus]),
      ).entries(),
    ].sort((a, b) => a[1].localeCompare(b[1], 'es')),
  );
  protected readonly visibleAreas = computed(() =>
    this.inventory
      .areas()
      .filter((a) => !this.filters().campusId || this.filters().campusId === a.campusId),
  );
  protected readonly statuses = this.historical
    ? ['Archivado']
    : ['Utilizable', 'Utilizable Asignados-', 'No asignable', 'Pendiente'];
  protected missingChoice(key: 'categoria' | 'fabricante') {
    const selected = key === 'categoria' ? this.filters().categoriaId : this.filters().fabricanteId;
    const options =
      key === 'categoria'
        ? this.inventory.choices()?.categorias
        : this.inventory.choices()?.fabricantes;
    return selected && options && !options.some((o) => o.id === selected) ? selected : null;
  }
  protected changeFilter(key: keyof ReturnType<typeof this.filters> | 'areaId', value: string) {
    const filters = { ...this.filters() };
    if (key === 'areaId') this.selectedArea.set(value);
    else if (value) filters[key] = value;
    else delete filters[key];
    if (
      key === 'campusId' &&
      value &&
      !this.inventory.areas().some((a) => a.campusId === value && a.id === this.selectedArea())
    )
      this.selectedArea.set('');
    this.filters.set(filters);
    this.refresh();
  }
  protected toggleFilters() {
    this.expanded.update((open) => !open);
    if (this.expanded() && !this.inventory.choices()) this.refresh();
  }
  protected resetFilters() {
    this.search.set('');
    this.selectedArea.set('');
    this.filters.set({});
    this.soloMantenimiento.set(false);
    this.expanded.set(false);
    this.refresh();
  }
  protected readonly cursors = signal<readonly (Cursor | null)[]>([null]);
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      this.coverage();
      this.id();
      untracked(() => {
        this.custody.close();
        this.creating.set(false);
        this.editing.set(null);
        this.search.set('');
        this.expanded.set(false);
        this.filters.set({});
        this.soloMantenimiento.set(false);
        this.selectedArea.set('');
        this.inventory.clear();
        this.refresh(true);
      });
    });
  }
  protected refresh(reloadAreas = false) {
    clearTimeout(this.timer);
    this.cursors.set([null]);
    void this.load(reloadAreas);
  }
  protected setPage(target: number) {
    if (target > this.cursors().length) this.next();
    else if (target < this.cursors().length) this.previous();
  }
  private next() {
    const cursor = this.inventory.page()?.next;
    if (cursor) {
      this.cursors.update((list) => [...list, cursor]);
      void this.load();
    }
  }
  private previous() {
    this.cursors.update((list) => list.slice(0, -1));
    void this.load();
  }
  private load(reloadAreas = false) {
    return this.inventory.load(
      {
        view: this.view,
        search: this.search(),
        ...this.filters(),
        ...(this.expanded() ? { includeFilters: true as const } : {}),
        ...(this.soloMantenimiento() && !this.historical
          ? { soloMantenimiento: true as const }
          : {}),
        ...(this.selectedArea() ? { areaId: this.selectedArea() } : {}),
      },
      this.id(),
      this.cursors().at(-1) ?? null,
      !this.id() && (reloadAreas || !this.inventory.areas().length),
    );
  }
}
