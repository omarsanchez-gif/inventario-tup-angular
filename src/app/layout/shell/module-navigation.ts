import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';

import { AuthFacade } from '../../core/auth/auth.facade';
import {
  maintenanceModuleDefinitions,
  permissionModuleDefinitions,
  responsivaModuleDefinitions,
} from '../../shared/models/catalog-permissions';
import { AppIcon } from '../../shared/ui/icon/app-icon';

@Component({
  selector: 'app-module-navigation',
  imports: [AppIcon, RouterLink, RouterLinkActive],
  templateUrl: './module-navigation.html',
  styleUrl: './module-navigation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuleNavigation {
  readonly selected = output<void>();
  protected readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly currentUrl = signal(this.router.url);
  protected readonly maintenanceOptions = computed(() =>
    maintenanceModuleDefinitions.filter(({ id }) => this.auth.can(id, 'ver')),
  );
  protected readonly maintenanceOpen = signal(this.router.url.startsWith('/mantenimiento/'));
  protected readonly maintenanceActive = computed(() =>
    this.currentUrl().startsWith('/mantenimiento/'),
  );
  protected toggleMaintenance(): void {
    this.maintenanceOpen.update((open) => !open);
  }
  protected readonly responsivaOptions = computed(() =>
    responsivaModuleDefinitions.filter(({ id }) => this.auth.can(id, 'ver')),
  );
  protected readonly responsivasOpen = signal(this.router.url.startsWith('/responsivas/'));
  protected readonly responsivasActive = computed(() =>
    this.currentUrl().startsWith('/responsivas/'),
  );
  protected toggleResponsivas(): void {
    this.responsivasOpen.update((open) => !open);
  }
  protected readonly settingsOpen = signal(this.router.url.startsWith('/configuraciones/'));
  protected readonly settingsRouteActive = computed(() =>
    this.currentUrl().startsWith('/configuraciones/'),
  );
  protected readonly settingsExpanded = this.settingsOpen.asReadonly();
  protected readonly settingsModules = permissionModuleDefinitions.filter(
    (module) => module.id !== 'activos',
  );
  protected readonly settingsVisible = computed(
    () =>
      this.auth.role() === 'admin' ||
      this.settingsModules.some(({ id }) => this.auth.can(id, 'ver')),
  );

  constructor() {
    effect(() => {
      if (!this.maintenanceOptions().length) this.maintenanceOpen.set(false);
      if (!this.responsivaOptions().length) this.responsivasOpen.set(false);
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        if (this.maintenanceActive()) this.maintenanceOpen.set(true);
        if (this.responsivasActive()) this.responsivasOpen.set(true);
        if (event.urlAfterRedirects.startsWith('/configuraciones/')) this.settingsOpen.set(true);
      });
  }
  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }
}
