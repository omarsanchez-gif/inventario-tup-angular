import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { InventoryCreateDialogComponent } from '../inventory-create-dialog/inventory-create-dialog.component';
import type { CreatedAsset } from '../inventory.gateway';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthFacade } from '../../../core/auth/auth.facade';
import { InventoryFacade } from '../inventory.facade';
import type { Cursor, InventoryView } from '../inventory.gateway';

@Component({
  imports: [RouterLink, InventoryCreateDialogComponent],
  providers: [InventoryFacade],
  templateUrl: './inventory-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'refresh()' },
})
export class InventoryPage {
  protected readonly inventory = inject(InventoryFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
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
    ]);
  });
  protected readonly field = signal<'placa' | 'nombre'>('placa');
  protected readonly search = signal('');
  private readonly appliedSearch = signal('');
  protected applySearch() {
    this.appliedSearch.set(this.search());
    this.refresh();
  }
  protected readonly selectedArea = signal('');
  protected readonly showAreas = signal(false);
  protected readonly cursors = signal<readonly (Cursor | null)[]>([null]);
  constructor() {
    effect(() => {
      this.coverage();
      this.id();
      untracked(() => {
        this.creating.set(false);
        this.selectedArea.set('');
        this.refresh();
      });
    });
  }
  protected refresh() {
    this.cursors.set([null]);
    void this.load();
  }
  protected toggleAreas() {
    this.showAreas.update((open) => !open);
    this.selectedArea.set('');
    this.refresh();
  }
  protected next() {
    const cursor = this.inventory.page()?.next;
    if (cursor) {
      this.cursors.update((list) => [...list, cursor]);
      void this.load();
    }
  }
  protected previous() {
    this.cursors.update((list) => list.slice(0, -1));
    void this.load();
  }
  private load() {
    return this.inventory.load(
      {
        view: this.view,
        field: this.field(),
        search: this.appliedSearch(),
        ...(this.selectedArea() ? { areaId: this.selectedArea() } : {}),
      },
      this.id(),
      this.cursors().at(-1) ?? null,
      this.showAreas(),
    );
  }
}
