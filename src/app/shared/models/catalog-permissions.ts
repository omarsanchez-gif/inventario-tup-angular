export const permissionModuleDefinitions = [
  {
    id: 'categorias',
    label: 'Categorías',
    route: '/configuraciones/categorias',
  },
  {
    id: 'fabricantes',
    label: 'Fabricantes',
    route: '/configuraciones/fabricantes',
  },
  {
    id: 'modelosActivos',
    label: 'Modelos de activos',
    route: '/configuraciones/modelos-activos',
  },
  {
    id: 'campus',
    label: 'Campus',
    route: '/configuraciones/campus',
  },
  {
    id: 'areas',
    label: 'Áreas',
    route: '/configuraciones/areas',
  },
  { id: 'activos', label: 'Activos', route: '/activos' },
] as const;
export const responsivaModuleDefinitions = [
  { id: 'misResponsivas', label: 'Mis responsivas', route: '/responsivas/mis-responsivas' },
  { id: 'responsivas', label: 'Ver responsivas', route: '/responsivas/generales' },
] as const;
export const maintenanceModuleDefinitions = [
  {
    id: 'misMantenimientos',
    label: 'Mis mantenimientos',
    route: '/mantenimiento/mis-mantenimientos',
  },
  {
    id: 'mantenimientos',
    label: 'Ver mantenimientos generales',
    route: '/mantenimiento/generales',
  },
] as const;
const allModules = [
  ...permissionModuleDefinitions,
  ...responsivaModuleDefinitions,
  ...maintenanceModuleDefinitions,
] as const;
const catalogActions = ['ver', 'crear', 'editar', 'cambiarEstado', 'eliminar'] as const;
export const permissionActionDefinitions = [
  { id: 'ver', label: 'Ver' },
  { id: 'crear', label: 'Crear' },
  { id: 'editar', label: 'Editar' },
  { id: 'cambiarEstado', label: 'Cambiar estado' },
  { id: 'eliminar', label: 'Eliminar' },
  { id: 'asignar', label: 'Asignar' },
  { id: 'generar', label: 'Generar' },
  { id: 'confirmarEntrega', label: 'Confirmar entrega' },
  { id: 'anular', label: 'Anular' },
  { id: 'programar', label: 'Programar' },
  { id: 'registrar', label: 'Registrar mantenimiento' },
] as const;

export type PermissionModule = (typeof allModules)[number]['id'];
export type PermissionAction = (typeof permissionActionDefinitions)[number]['id'];
export type PermissionMap = Readonly<Record<PermissionModule, readonly PermissionAction[]>>;

export const permissionModules = allModules.map(({ id }) => id) as readonly PermissionModule[];
export const permissionActions = permissionActionDefinitions.map(
  ({ id }) => id,
) as readonly PermissionAction[];

function permissionMap(
  factory: (module: PermissionModule) => readonly PermissionAction[],
): PermissionMap {
  return Object.fromEntries(
    permissionModules.map((module) => [module, factory(module)]),
  ) as PermissionMap;
}

export function emptyPermissionMap(): PermissionMap {
  return permissionMap(() => []);
}

export function fullPermissionMap(): PermissionMap {
  return permissionMap(actionsFor);
}

export function actionsFor(module: PermissionModule): readonly PermissionAction[] {
  if (module === 'misResponsivas' || module === 'misMantenimientos') return ['ver'];
  if (module === 'mantenimientos') return ['ver', 'programar', 'registrar'];
  if (module === 'responsivas') return ['ver', 'generar', 'confirmarEntrega', 'anular'];
  return module === 'activos' ? ['ver', 'crear', 'editar', 'asignar'] : catalogActions;
}

export function hasPermission(
  role: 'admin' | 'usuario' | null,
  permissions: PermissionMap | null | undefined,
  module: PermissionModule,
  action: PermissionAction,
): boolean {
  if (!actionsFor(module).includes(action)) return false;
  return (
    role === 'admin' ||
    (role === 'usuario' &&
      permissions?.[module]?.includes('ver') === true &&
      permissions[module].includes(action))
  );
}
