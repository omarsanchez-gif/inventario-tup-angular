import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { AuthFacade } from '../../../core/auth/auth.facade';
import { SessionScope } from '../../../core/auth/session-scope';
import { AREAS_GATEWAY } from '../../areas/data/areas.gateway';
import type { InventoryArea } from '../../../shared/models/inventory-area';
import type { UserRole } from '../../../shared/models/authorized-user';
import type { SystemUser } from '../../../shared/models/system-user';
import {
  actionsFor,
  permissionActionDefinitions,
  permissionActions,
  permissionModuleDefinitions,
  permissionModules,
  type PermissionAction,
  type PermissionMap,
  type PermissionModule,
} from '../../../shared/models/catalog-permissions';
import { AppDialog } from '../../../shared/ui/dialog/app-dialog';
import { AppIcon } from '../../../shared/ui/icon/app-icon';
import { AppPagination } from '../../../shared/ui/pagination/app-pagination';
import { UsersFacade } from '../state/users.facade';

interface PermissionOption {
  module: PermissionModule;
  id: PermissionAction;
  label: string;
}

type PermissionActionControls = Record<PermissionAction, FormControl<boolean>>;
type PermissionFormControls = Record<PermissionModule, FormGroup<PermissionActionControls>>;

@Component({
  selector: 'app-users-page',
  imports: [AppDialog, AppIcon, AppPagination, ReactiveFormsModule],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage implements OnDestroy {
  private readonly formBuilder = inject(FormBuilder);
  private readonly sessionScope = inject(SessionScope);
  protected readonly auth = inject(AuthFacade);
  protected readonly users = inject(UsersFacade);
  protected readonly formVisible = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly pendingDeletion = signal<SystemUser | null>(null);
  protected readonly permissionsUser = signal<SystemUser | null>(null);
  protected readonly openPermissionModule = signal<PermissionModule | null>(null);
  protected readonly permissionModules = [
    ...permissionModuleDefinitions,
    { id: 'responsivas', label: 'Responsivas' } as const,
    { id: 'mantenimientos', label: 'Mantenimiento' } as const,
  ].map((section) => {
    const options: PermissionOption[] = permissionActionDefinitions
      .filter(({ id }) => actionsFor(section.id).includes(id))
      .map(({ id, label }) => ({
        module: section.id,
        id,
        label:
          (section.id === 'responsivas' || section.id === 'mantenimientos') && id === 'ver'
            ? 'Ver generales'
            : label,
      }));
    if (section.id === 'responsivas')
      options.unshift({ module: 'misResponsivas', id: 'ver', label: 'Ver propias' });
    if (section.id === 'mantenimientos')
      options.unshift({ module: 'misMantenimientos', id: 'ver', label: 'Ver propios' });
    return { ...section, options };
  });
  private readonly areasGateway = inject(AREAS_GATEWAY);
  protected readonly areaOptions = signal<readonly InventoryArea[]>([]);
  protected readonly areaIds = signal<readonly string[]>([]);
  protected readonly areaStatus = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  private areaRequest = 0;
  protected async loadAreas(): Promise<void> {
    const request = ++this.areaRequest;
    const user = this.permissionsUser();
    this.areaStatus.set('loading');
    try {
      const result = await this.areasGateway.list();
      if (request !== this.areaRequest || this.permissionsUser() !== user) return;
      this.areaOptions.set(
        result.items.filter(
          (a) => (a.activo && a.campus.activo !== false) || this.areaIds().includes(a.documentId),
        ),
      );
      this.areaStatus.set('ready');
    } catch {
      if (request === this.areaRequest && this.permissionsUser() === user)
        this.areaStatus.set('error');
    }
  }
  protected toggleArea(id: string, checked: boolean): void {
    this.areaIds.update((ids) =>
      checked ? [...new Set([...ids, id])] : ids.filter((x) => x !== id),
    );
  }
  protected readonly pageSize = 10;
  protected readonly currentPage = signal(1);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.users.filteredUsers().length / this.pageSize)),
  );
  protected readonly activePage = computed(() => Math.min(this.currentPage(), this.totalPages()));
  protected readonly paginatedUsers = computed(() => {
    const start = (this.activePage() - 1) * this.pageSize;
    return this.users.filteredUsers().slice(start, start + this.pageSize);
  });
  protected readonly form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    rol: ['usuario' as UserRole, Validators.required],
    activo: [true],
  });
  protected readonly permissionsForm = this.formBuilder.nonNullable.group(
    Object.fromEntries(
      permissionModules.map((module) => [module, this.permissionControls()]),
    ) as PermissionFormControls,
  );
  private readonly unregisterAdminAccessListener: () => void;

  constructor() {
    this.unregisterAdminAccessListener = this.sessionScope.registerAdminAccessListener(
      (allowed) => {
        if (!allowed) this.closePrivateDialogs();
      },
    );
    void this.users.load();
  }

  ngOnDestroy(): void {
    this.unregisterAdminAccessListener();
  }

  protected openNew(): void {
    this.users.clearMessages();
    this.editingId.set(null);
    this.form.reset({ nombre: '', correo: '', rol: 'usuario', activo: true });
    this.form.controls.correo.enable();
    this.form.controls.activo.enable();
    this.formVisible.set(true);
  }

  protected edit(user: SystemUser): void {
    this.users.clearMessages();
    this.editingId.set(user.documentId);
    this.form.reset({
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      activo: user.activo,
    });
    if (user.uid) {
      this.form.controls.correo.disable();
    } else {
      this.form.controls.correo.enable();
    }
    this.form.controls.activo.disable();
    this.formVisible.set(true);
  }

  protected closeForm(): void {
    this.formVisible.set(false);
    this.editingId.set(null);
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const editingId = this.editingId();
    const completed = editingId
      ? await this.users.update({
          documentId: editingId,
          nombre: raw.nombre,
          correo: raw.correo,
          rol: raw.rol,
        })
      : await this.users.create(raw);
    if (completed) this.closeForm();
  }

  protected setQuery(event: Event): void {
    this.users.setQuery((event.target as HTMLInputElement).value);
    this.currentPage.set(1);
  }

  protected setPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  protected isSelf(user: SystemUser): boolean {
    return user.uid !== null && user.uid === this.auth.user()?.uid;
  }

  protected async toggleStatus(user: SystemUser): Promise<void> {
    if (this.isSelf(user)) return;
    await this.users.setStatus(user);
  }

  protected requestDeletion(user: SystemUser): void {
    if (this.isSelf(user)) return;
    this.users.clearMessages();
    this.pendingDeletion.set(user);
  }

  protected cancelDeletion(): void {
    if (!this.users.saving()) {
      this.users.clearMessages();
      this.pendingDeletion.set(null);
    }
  }

  protected async confirmDeletion(): Promise<void> {
    const user = this.pendingDeletion();
    if (!user || this.users.saving()) return;
    if (await this.users.delete(user)) this.pendingDeletion.set(null);
  }

  protected openPermissions(user: SystemUser): void {
    if (user.rol !== 'usuario' || this.isSelf(user)) return;
    this.users.clearMessages();
    for (const module of permissionModules) {
      const actions = user.permisos[module] ?? [];
      for (const action of permissionActions) {
        this.permissionsForm.controls[module].controls[action].setValue(actions.includes(action));
      }
    }
    this.openPermissionModule.set(
      this.permissionModules.find(({ options }) =>
        options.some(({ module }) => user.permisos[module]?.includes('ver')),
      )?.id ?? this.permissionModules[0].id,
    );
    this.permissionsUser.set(user);
    this.areaRequest++;
    this.areaIds.set(user.areaIds ?? []);
    this.areaOptions.set([]);
    this.areaStatus.set('idle');
    if (this.openPermissionModule() === 'activos') void this.loadAreas();
  }

  private clearPermissionDialog(): void {
    this.permissionsUser.set(null);
    this.openPermissionModule.set(null);
    this.areaRequest++;
    this.areaIds.set([]);
    this.areaOptions.set([]);
    this.areaStatus.set('idle');
  }

  protected closePermissions(): void {
    if (this.users.saving()) return;
    this.users.clearMessages();
    this.clearPermissionDialog();
  }

  protected togglePermissionModule(module: PermissionModule): void {
    this.openPermissionModule.update((current) => (current === module ? null : module));
    if (this.openPermissionModule() === 'activos' && this.areaStatus() === 'idle')
      void this.loadAreas();
  }

  protected permissionPanelId(module: PermissionModule): string {
    return `${module}-permissions-panel`;
  }

  protected permissionSelectionSummary(options: readonly PermissionOption[]): string {
    const selected = options.filter(
      ({ module, id }) => this.permissionsForm.controls[module].controls[id].value,
    );
    if (!selected.length) return 'Sin acceso';
    if (selected.length === options.length) return 'Acceso completo';
    if (selected.length === 1) return selected[0].label === 'Ver' ? 'Solo ver' : selected[0].label;
    return `${selected.length} permisos`;
  }

  protected permissionChanged(module: PermissionModule, action: PermissionAction): void {
    const controls = this.permissionsForm.controls[module].controls;
    if (action === 'ver' && !controls.ver.value) {
      this.permissionsForm.controls[module].reset();
    } else if (action !== 'ver' && controls[action].value) {
      controls.ver.setValue(true);
    }
  }

  protected async savePermissions(): Promise<void> {
    const user = this.permissionsUser();
    if (!user || this.users.saving()) return;
    const raw = this.permissionsForm.getRawValue();
    const permissions = Object.fromEntries(
      permissionModules.map((module) => [
        module,
        actionsFor(module).filter((action) => raw[module][action]),
      ]),
    ) as unknown as PermissionMap;
    const previous = new Set(user.areaIds ?? []);
    const selected = this.areaIds();
    const changed =
      this.areaStatus() === 'ready' &&
      (previous.size !== selected.length || selected.some((id) => !previous.has(id)));
    const saved = changed
      ? await this.users.setPermissions(user, permissions, selected)
      : await this.users.setPermissions(user, permissions);
    if (saved) this.clearPermissionDialog();
  }

  protected permissionSummary(user: SystemUser): string {
    if (user.rol === 'admin') return 'Acceso total por rol';
    const count = this.permissionModules.filter(({ options }) =>
      options.some(({ module }) => user.permisos[module]?.includes('ver')),
    ).length;
    return count === 0 ? 'Sin permisos' : count === 1 ? '1 módulo' : `${count} módulos`;
  }

  protected formatAccess(value: string | null): string {
    if (!value) return 'Sin acceso';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Sin acceso'
      : new Intl.DateTimeFormat('es-MX', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'America/Cancun',
        }).format(date);
  }

  private permissionControls(): FormGroup<PermissionActionControls> {
    return this.formBuilder.nonNullable.group(
      Object.fromEntries(permissionActions.map((action) => [action, false])) as Record<
        PermissionAction,
        boolean
      >,
    );
  }

  private closePrivateDialogs(): void {
    this.formVisible.set(false);
    this.editingId.set(null);
    this.pendingDeletion.set(null);
    this.clearPermissionDialog();
  }
}
