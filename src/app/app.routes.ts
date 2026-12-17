import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';
import { authorizedGuard } from './core/guards/authorized.guard';
import { guestGuard } from './core/guards/guest.guard';
import { capabilityGuard } from './core/guards/capability.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/authentication/login/login').then((component) => component.Login),
    title: 'Acceso | Sistema de Inventario TUP',
  },
  {
    path: '',
    canActivate: [authorizedGuard],
    loadComponent: () =>
      import('./layout/shell/admin-shell').then((component) => component.AdminShell),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page').then(
            (component) => component.DashboardPage,
          ),
        title: 'Dashboard | Sistema de Inventario TUP',
      },
      ...['activos', 'activos/ficha/:id', 'activos/historico', 'activos/historico/ficha/:id'].map(
        (path) => ({
          path,
          canActivate: [capabilityGuard('activos')],
          data: { view: path.includes('/historico') ? 'historico' : 'activo' },
          loadComponent: () =>
            import('./features/inventory/inventory-page/inventory-page').then(
              (m) => m.InventoryPage,
            ),
          title: path.includes('/historico')
            ? 'Histórico | Sistema de Inventario TUP'
            : 'Activos | Sistema de Inventario TUP',
        }),
      ),
      {
        path: 'mantenimiento/invitacion/:id',
        loadComponent: () =>
          import('./features/maintenance/invitation-page').then((m) => m.InvitationPage),
        title: 'Invitación de mantenimiento | Sistema de Inventario TUP',
      },
      {
        path: 'mantenimiento/mis-mantenimientos',
        canActivate: [capabilityGuard('misMantenimientos')],
        loadComponent: () =>
          import('./features/maintenance/personal-page').then((m) => m.PersonalMaintenancePage),
        title: 'Mis mantenimientos | Sistema de Inventario TUP',
      },
      {
        path: 'mantenimiento/generales',
        canActivate: [capabilityGuard('mantenimientos')],
        loadComponent: () =>
          import('./features/maintenance/general-page').then((m) => m.GeneralMaintenancePage),
        title: 'Ver mantenimientos generales | Sistema de Inventario TUP',
      },
      {
        path: 'mantenimiento/programar',
        canActivate: [capabilityGuard('mantenimientos', 'programar')],
        loadComponent: () =>
          import('./features/maintenance/schedule-page').then((m) => m.SchedulePage),
        title: 'Programar mantenimiento | Sistema de Inventario TUP',
      },
      {
        path: 'responsivas/mis-responsivas',
        canActivate: [capabilityGuard('misResponsivas')],
        loadComponent: () =>
          import('./features/personal-responsivas/personal-page').then(
            (m) => m.PersonalPageComponent,
          ),
        title: 'Mis responsivas | Sistema de Inventario TUP',
      },
      {
        path: 'responsivas/generales',
        canActivate: [capabilityGuard('responsivas')],
        loadComponent: () =>
          import('./features/responsivas/responsivas-page').then((m) => m.ResponsivasPage),
        title: 'Ver responsivas | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/responsivas',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/responsiva-settings/settings-page').then((m) => m.SettingsPage),
        title: 'Plantilla de responsivas | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/mantenimiento',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/maintenance-settings/settings-page').then(
            (m) => m.MaintenanceSettingsPage,
          ),
        title: 'Plantilla de mantenimiento | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/horarios-mantenimiento',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/maintenance/hours-page').then((m) => m.HoursPage),
        title: 'Horarios de mantenimiento | Sistema de Inventario TUP',
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/users/users-page/users-page').then((component) => component.UsersPage),
        title: 'Usuarios | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/categorias',
        canActivate: [capabilityGuard('categorias')],
        loadComponent: () =>
          import('./features/categories/categories-page/categories-page').then(
            (component) => component.CategoriesPage,
          ),
        title: 'Categorías | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/fabricantes',
        canActivate: [capabilityGuard('fabricantes')],
        loadComponent: () =>
          import('./features/manufacturers/manufacturers-page/manufacturers-page').then(
            (component) => component.ManufacturersPage,
          ),
        title: 'Fabricantes | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/modelos-activos',
        canActivate: [capabilityGuard('modelosActivos')],
        loadComponent: () =>
          import('./features/asset-models/asset-models-page/asset-models-page').then(
            (component) => component.AssetModelsPage,
          ),
        title: 'Modelos de activos | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/campus',
        canActivate: [capabilityGuard('campus')],
        loadComponent: () =>
          import('./features/campuses/campuses-page/campuses-page').then(
            (component) => component.CampusesPage,
          ),
        title: 'Campus | Sistema de Inventario TUP',
      },
      {
        path: 'configuraciones/areas',
        canActivate: [capabilityGuard('areas')],
        loadComponent: () =>
          import('./features/areas/areas-page/areas-page').then((component) => component.AreasPage),
        title: 'Áreas | Sistema de Inventario TUP',
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
