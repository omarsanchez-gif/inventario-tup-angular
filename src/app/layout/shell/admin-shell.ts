import {
  afterNextRender,
  ElementRef,
  Injector,
  viewChild,
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
  effect,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  maintenanceModuleDefinitions,
  permissionModuleDefinitions,
  responsivaModuleDefinitions,
  type PermissionModule,
} from '../../shared/models/catalog-permissions';
import { cycleFocus } from '../../shared/ui/cycle-focus';
import { AppIcon } from '../../shared/ui/icon/app-icon';

@Component({
  selector: 'app-admin-shell',
  imports: [AppIcon, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShell implements OnDestroy {
  private readonly injector = inject(Injector);
  private readonly menu = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');
  protected readonly mobileMenu = computed(() => !this.desktop() && this.navigationOpen());
  protected readonly cycleFocus = cycleFocus;
  protected readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly sessionScope = inject(SessionScope);
  private readonly currentUrl = signal(this.router.url);
  private readonly desktopMedia =
    typeof window === 'undefined' ? null : window.matchMedia('(min-width: 64rem)');
  protected readonly desktop = signal(this.desktopMedia?.matches ?? true);
  protected readonly navigationOpen = signal(this.desktopMedia?.matches ?? true);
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
  protected readonly menuActionLabel = computed(() =>
    this.navigationOpen() ? 'Ocultar menú principal' : 'Mostrar menú principal',
  );
  protected readonly initials = computed(() => {
    const name = this.auth.user()?.nombre.trim() ?? '';
    const parts = name.split(/\s+/u).filter(Boolean);
    const selected = parts.length > 1 ? [parts[0], parts.at(-1)] : parts;
    return (
      selected
        .map((part) => part?.charAt(0) ?? '')
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'TU'
    );
  });
  private readonly unregisterCapabilityListeners: (() => void)[] = [];
  private readonly unregisterAdminAccessListener: () => void;

  private readonly handleViewportChange = (event: MediaQueryListEvent): void => {
    this.desktop.set(event.matches);
    this.navigationOpen.set(event.matches);
  };

  constructor() {
    effect(() => {
      if (!this.maintenanceOptions().length) this.maintenanceOpen.set(false);
      if (!this.responsivaOptions().length) this.responsivasOpen.set(false);
    });
    this.unregisterCapabilityListeners.push(
      this.sessionScope.registerCapabilityListener('mantenimientos', (change) => {
        if (
          !change.allowed &&
          change.action === 'programar' &&
          this.router.url.startsWith('/mantenimiento/programar')
        )
          void this.router.navigateByUrl('/dashboard', { replaceUrl: true });
      }),
    );
    this.unregisterAdminAccessListener = this.sessionScope.registerAdminAccessListener(
      (allowed) => {
        if (
          !allowed &&
          (this.router.url.startsWith('/usuarios') ||
            this.router.url.startsWith('/configuraciones/responsivas') ||
            this.router.url.startsWith('/configuraciones/mantenimiento') ||
            this.router.url.startsWith('/configuraciones/horarios-mantenimiento'))
        ) {
          void this.router.navigateByUrl('/dashboard', { replaceUrl: true });
        }
      },
    );
    this.desktopMedia?.addEventListener('change', this.handleViewportChange);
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
    for (const { id: module } of [
      ...permissionModuleDefinitions,
      ...responsivaModuleDefinitions,
      ...maintenanceModuleDefinitions,
    ]) {
      this.unregisterCapabilityListeners.push(
        this.sessionScope.registerCapabilityListener(module, (change) => {
          if (change.action === 'ver' && !change.allowed && this.routeUsesModule(module)) {
            void this.router.navigateByUrl('/dashboard', { replaceUrl: true });
          }
        }),
      );
    }
  }

  ngOnDestroy(): void {
    this.desktopMedia?.removeEventListener('change', this.handleViewportChange);
    this.unregisterAdminAccessListener();
    for (const unregister of this.unregisterCapabilityListeners) unregister();
  }

  @HostListener('document:keydown.escape')
  protected closeNavigationWithEscape(): void {
    if (this.mobileMenu()) this.closeNavigationOnMobile();
  }

  @HostListener('window:focus')
  protected refreshPermissions(): void {
    void this.auth.refreshAuthorization();
  }

  protected toggleNavigation(): void {
    if (this.mobileMenu()) return this.closeNavigationOnMobile();
    this.navigationOpen.update((open) => !open);
    if (this.navigationOpen()) {
      afterNextRender(
        () => {
          if (this.navigationOpen())
            this.sidebar().nativeElement.querySelector<HTMLElement>('.navigation__link')?.focus();
        },
        { injector: this.injector },
      );
    }
  }

  protected closeNavigationOnMobile(): void {
    if (!this.mobileMenu()) return;
    this.navigationOpen.set(false);
    afterNextRender(
      () => {
        if (!this.navigationOpen()) this.menu().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  protected logout(): void {
    this.closeNavigationOnMobile();
    void this.auth.logout();
  }

  private routeUsesModule(module: PermissionModule): boolean {
    const definition = [
      ...permissionModuleDefinitions,
      ...responsivaModuleDefinitions,
      ...maintenanceModuleDefinitions,
    ].find(({ id }) => id === module);
    return definition ? this.router.url.startsWith(definition.route) : false;
  }
}
