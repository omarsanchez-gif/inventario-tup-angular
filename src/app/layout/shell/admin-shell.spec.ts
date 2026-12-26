import { Component, signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import type { AuthorizedUser } from '../../shared/models/authorized-user';
import {
  emptyPermissionMap,
  fullPermissionMap,
  permissionModuleDefinitions,
  type PermissionMap,
} from '../../shared/models/catalog-permissions';
import { AdminShell } from './admin-shell';

@Component({ template: '' })
class RouteStub {}

describe('AdminShell', () => {
  const user: AuthorizedUser = {
    uid: 'admin-1',
    nombre: 'Omar Sánchez',
    correo: 'omar.sanchez@tecplayacar.edu.mx',
    rol: 'admin',
    activo: true,
    permisos: fullPermissionMap(),
  };
  let desktop = true;
  let fixture: ComponentFixture<AdminShell>;
  let logout: ReturnType<typeof vi.fn>;
  let viewportListener: ((event: MediaQueryListEvent) => void) | undefined;
  let roleState: WritableSignal<'admin' | 'usuario' | null>;
  let can: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockImplementation(
        () =>
          ({
            matches: desktop,
            media: '(min-width: 64rem)',
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(
              (_type: string, listener: (event: MediaQueryListEvent) => void) => {
                viewportListener = listener;
              },
            ),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(() => true),
          }) as unknown as MediaQueryList,
      ),
    });
    logout = vi.fn();
    const userState = signal<AuthorizedUser | null>(user);
    roleState = signal<'admin' | 'usuario' | null>('admin');
    can = vi.fn(() => roleState() === 'admin');

    await TestBed.configureTestingModule({
      imports: [AdminShell],
      providers: [
        provideRouter([
          { path: 'dashboard', component: RouteStub },
          { path: 'usuarios', component: RouteStub },
          ...permissionModuleDefinitions.map(({ route }) => ({
            path: route.slice(1),
            component: RouteStub,
          })),
        ]),
        {
          provide: AuthFacade,
          useValue: {
            user: userState.asReadonly(),
            role: roleState.asReadonly(),
            can,
            refreshAuthorization: vi.fn().mockResolvedValue(true),
            logout,
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    desktop = true;
    viewportListener = undefined;
  });

  function createShell(): void {
    fixture = TestBed.createComponent(AdminShell);
    fixture.detectChanges();
  }

  it('shows module icons and fully toggles the desktop navigation', () => {
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    const button = element.querySelector<HTMLButtonElement>('.topbar__menu')!;
    const sidebar = element.querySelector<HTMLElement>('#navigation-sidebar')!;

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.getAttribute('aria-hidden')).toBe('false');
    expect(element.querySelector('[data-icon="dashboard"]')).toBeTruthy();
    expect(element.querySelector('[data-icon="users"]')).toBeTruthy();

    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.getAttribute('aria-hidden')).toBe('true');
    expect(sidebar.hasAttribute('inert')).toBe(true);

    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.hasAttribute('inert')).toBe(false);
  });

  it('starts closed on mobile and supports every drawer close action', () => {
    desktop = false;
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    const button = element.querySelector<HTMLButtonElement>('.topbar__menu')!;

    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    element.querySelector<HTMLButtonElement>('.navigation-backdrop')!.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    fixture.detectChanges();
    element.querySelector<HTMLAnchorElement>('.navigation__link')!.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('.navigation-backdrop')).toBeFalsy();
  });

  it('restores the appropriate state when the responsive breakpoint changes', () => {
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    const button = element.querySelector<HTMLButtonElement>('.topbar__menu')!;

    viewportListener?.({ matches: false } as MediaQueryListEvent);
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    viewportListener?.({ matches: true } as MediaQueryListEvent);
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('shows an accessible admin settings group with the implemented children', async () => {
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    const settings = element.querySelector<HTMLButtonElement>(
      '[aria-controls="settings-navigation"]',
    )!;

    expect(settings).toBeTruthy();
    expect(settings.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('[data-icon="settings"]')).toBeTruthy();

    settings.click();
    fixture.detectChanges();
    expect(settings.getAttribute('aria-expanded')).toBe('true');
    expect(
      [...element.querySelectorAll('#settings-navigation .navigation__sublink')].map((link) =>
        link.textContent?.trim(),
      ),
    ).toEqual([
      ...permissionModuleDefinitions.filter(({ id }) => id !== 'activos').map(({ label }) => label),
      'Responsivas',
      'Plantilla de mantenimiento',
      'Horarios de mantenimiento',
    ]);
    expect(element.querySelector('a[href="/activos"]')?.textContent?.trim()).toBe('Activos');

    await TestBed.inject(Router).navigateByUrl('/configuraciones/categorias');
    fixture.detectChanges();
    expect(settings.classList).toContain('navigation__link--parent-active');
    expect(element.querySelector('.navigation__sublink--active')).toBeTruthy();

    await TestBed.inject(Router).navigateByUrl('/configuraciones/fabricantes');
    fixture.detectChanges();
    expect(element.querySelector('.navigation__sublink--active')?.textContent).toContain(
      'Fabricantes',
    );

    settings.click();
    fixture.detectChanges();
    expect(settings.getAttribute('aria-expanded')).toBe('false');
    expect(settings.classList).toContain('navigation__link--parent-active');
    expect(element.querySelector('#settings-navigation')).toBeFalsy();

    settings.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(settings.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('.navigation__sublink--active')).toBeTruthy();
  });

  it('uses the same typography for every primary navigation option', () => {
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    const links = element.querySelectorAll<HTMLElement>('.navigation > .navigation__link');
    const settings = element.querySelector<HTMLElement>('[aria-controls="settings-navigation"]')!;
    const dashboardStyle = getComputedStyle(links[0]);
    const usersStyle = getComputedStyle(links[1]);
    const settingsStyle = getComputedStyle(settings);

    expect(settingsStyle.fontSize).toBe(dashboardStyle.fontSize);
    expect(settingsStyle.fontSize).toBe(usersStyle.fontSize);
    expect(settingsStyle.fontWeight).toBe(dashboardStyle.fontWeight);
    expect(settingsStyle.fontWeight).toBe(usersStyle.fontWeight);
  });

  it('RESP-008 RESP-009 filters both options independently and removes an empty group on refresh', () => {
    roleState.set('usuario');
    const grants = signal(['misResponsivas', 'responsivas']);
    can.mockImplementation(
      (id: string, action: string) => action === 'ver' && grants().includes(id),
    );
    createShell();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = () =>
      root.querySelector<HTMLButtonElement>('[aria-controls="responsivas-navigation"]');
    toggle()!.click();
    fixture.detectChanges();
    const options = () =>
      [
        ...root.querySelectorAll<HTMLButtonElement>(
          '#responsivas-navigation button:disabled, #responsivas-navigation a',
        ),
      ].map((b) => b.textContent?.trim());
    expect(options()).toEqual(['Mis responsivas', 'Ver responsivas']);
    expect(root.querySelector('[href="/responsivas/mis-responsivas"]')).not.toBeNull();
    expect(root.querySelector('[href="/usuarios"]')).toBeNull();
    for (const [id, name] of [
      ['responsivas', 'Ver responsivas'],
      ['misResponsivas', 'Mis responsivas'],
    ]) {
      grants.set([id]);
      fixture.detectChanges();
      expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
      expect(options()).toEqual([name]);
    }
    grants.set([]);
    fixture.detectChanges();
    expect(toggle()).toBeNull();
    grants.set(['misResponsivas']);
    fixture.detectChanges();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
  });

  it('hides settings from the usuario role', () => {
    roleState.set('usuario');
    createShell();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[aria-controls="settings-navigation"]')).toBeFalsy();
    expect(element.textContent).not.toContain('Categorías');
  });

  it('LAY-022 LAY-023 LAY-026 shows only granted configuration links to usuario', () => {
    roleState.set('usuario');
    can.mockImplementation((module: string) => module === 'fabricantes');
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('[aria-controls="settings-navigation"]')!.click();
    fixture.detectChanges();

    expect(
      [...element.querySelectorAll('#settings-navigation .navigation__sublink')].map((link) =>
        link.textContent?.trim(),
      ),
    ).toEqual(['Fabricantes']);
    expect(element.textContent).not.toContain('Usuarios');
    expect(element.textContent).not.toContain('Campus');
    expect(element.textContent).not.toContain('Áreas');
  });

  it('LAY-026 shows Campus independently when it is the only granted module', () => {
    roleState.set('usuario');
    can.mockImplementation((module: string) => module === 'campus');
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('[aria-controls="settings-navigation"]')!.click();
    fixture.detectChanges();

    expect(
      [...element.querySelectorAll('#settings-navigation .navigation__sublink')].map((link) =>
        link.textContent?.trim(),
      ),
    ).toEqual(['Campus']);
    expect(element.textContent).not.toContain('Usuarios');
  });

  it('CAL-013 keeps a single labelled menu, active page and expanded group across navigation', async () => {
    createShell();
    const root = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/configuraciones/areas');
    await fixture.whenStable();
    fixture.detectChanges();
    const nav = root.querySelector('nav[aria-label="Módulos"]')!;
    expect(root.querySelectorAll('nav')).toHaveLength(1);
    const toggle = nav.querySelector<HTMLButtonElement>('[aria-controls="settings-navigation"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toContain('Áreas');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await router.navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toContain('Dashboard');
    expect(toggle.classList.contains('navigation__link--parent-active')).toBe(false);
  });

  it('LAY-029 shows Areas independently when it is the only granted module', () => {
    roleState.set('usuario');
    can.mockImplementation((module: string) => module === 'areas');
    createShell();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('[aria-controls="settings-navigation"]')!.click();
    fixture.detectChanges();
    expect(
      [...element.querySelectorAll('#settings-navigation .navigation__sublink')].map((link) =>
        link.textContent?.trim(),
      ),
    ).toEqual(['Áreas']);
    expect(element.textContent).not.toContain('Usuarios');
  });

  it('LAY-028 LAY-031 LAY-032 leaves every registered module route when Ver is revoked', async () => {
    createShell();
    const router = TestBed.inject(Router);
    const scope = TestBed.inject(SessionScope);
    for (const module of permissionModuleDefinitions) {
      const granted = {
        ...emptyPermissionMap(),
        [module.id]: ['ver'] as const,
      } as PermissionMap;
      scope.reconcileCapabilities('usuario', emptyPermissionMap(), 'usuario', granted);
      await router.navigateByUrl(module.route);
      scope.reconcileCapabilities('usuario', granted, 'usuario', emptyPermissionMap());
      await fixture.whenStable();

      expect(router.url).toBe('/dashboard');
    }
    expect(logout).not.toHaveBeenCalled();
  });

  it('LAY-033 leaves Usuarios on admin loss without closing the valid session or reviving the route', async () => {
    createShell();
    const router = TestBed.inject(Router);
    const scope = TestBed.inject(SessionScope);
    await router.navigateByUrl('/usuarios');

    roleState.set('usuario');
    scope.reconcileAdminAccess('admin', 'usuario');
    await fixture.whenStable();
    expect(router.url).toBe('/dashboard');
    expect(logout).not.toHaveBeenCalled();

    roleState.set('admin');
    scope.reconcileAdminAccess('usuario', 'admin');
    await fixture.whenStable();
    expect(router.url).toBe('/dashboard');
    expect(logout).not.toHaveBeenCalled();
  });
});
