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
    this.timer = setTimeout(() => this.refresh(), 250);
  }
  protected readonly selectedArea = signal('');
  protected readonly soloMantenimiento = signal(false);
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
