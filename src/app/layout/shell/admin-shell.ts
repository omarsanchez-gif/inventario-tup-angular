import {
  afterNextRender,
  ElementRef,
  Injector,
  viewChild,
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { ModuleNavigation } from './module-navigation';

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
  imports: [AppIcon, RouterLink, ModuleNavigation, RouterOutlet],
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
  private readonly desktopMedia =
    typeof window === 'undefined' ? null : window.matchMedia('(min-width: 64rem)');
  protected readonly desktop = signal(this.desktopMedia?.matches ?? true);
  protected readonly navigationOpen = signal(this.desktopMedia?.matches ?? true);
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
