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
import { toSignal } from '@angular/core/rxjs-interop';
import { InventoryCreateDialogComponent } from '../inventory-create-dialog/inventory-create-dialog.component';
import { InventoryStatusDialogComponent } from '../inventory-status-dialog/inventory-status-dialog.component';
import { AppIcon } from '../../../shared/ui/icon/app-icon';
import type { CreatedAsset, InventoryItem } from '../inventory.gateway';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthFacade } from '../../../core/auth/auth.facade';
import { InventoryFacade } from '../inventory.facade';
import { inventoryPageSize, type Cursor, type InventoryView } from '../inventory.gateway';
import { AppPagination } from '../../../shared/ui/pagination/app-pagination';

@Component({
  imports: [
    RouterLink,
    InventoryCreateDialogComponent,
    InventoryStatusDialogComponent,
    AppIcon,
    AppPagination,
  ],
  providers: [InventoryFacade],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'refresh(true)' },
})
export class InventoryPage {
  protected readonly inventory = inject(InventoryFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
  protected readonly editing = signal<InventoryItem | null>(null);
  protected readonly canEdit = computed(() => this.auth.can('activos', 'editar'));
  protected statusSaved(result: CreatedAsset) {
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
  private readonly view: InventoryView = this.historical ? 'historico' : 'activo';
  private readonly coverage = computed(() => {
    const u = this.auth.user();
    return JSON.stringify([
      u?.uid,
      u?.rol,
      u?.areaIds ?? [],
      this.auth.can('activos', 'ver'),
      this.canCreate(),
      this.canEdit(),
    ]);
  });
  protected readonly field = signal<'placa' | 'nombre'>('placa');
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
  protected readonly showAreas = signal(false);
  protected readonly cursors = signal<readonly (Cursor | null)[]>([null]);
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      this.coverage();
      this.id();
      untracked(() => {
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
  protected toggleAreas() {
    this.showAreas.update((open) => !open);
    this.selectedArea.set('');
    this.refresh(true);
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
        field: this.field(),
        search: this.search(),
        ...(this.selectedArea() ? { areaId: this.selectedArea() } : {}),
      },
      this.id(),
      this.cursors().at(-1) ?? null,
      this.showAreas() && (reloadAreas || !this.inventory.areas().length),
    );
  }
}
