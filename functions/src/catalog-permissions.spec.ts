import { describe, expect, it } from 'vitest';

import {
  canonicalPermissionFromData,
  emptyPermissionMap,
  sanitizePermissionMap,
  validatePermissionMap,
} from './catalog-permissions.js';

describe('catalog permissions', () => {
  it('RESP-007 separates both readings and requires general access for each management action', () => {
    const profile = { activo: true, rol: 'usuario', permisos: { misResponsivas: ['ver'] } };
    expect(canonicalPermissionFromData(profile, 'misResponsivas', 'ver')).toBe(true);
    expect(canonicalPermissionFromData(profile, 'responsivas', 'ver')).toBe(false);
    expect(
      canonicalPermissionFromData({ ...profile, activo: false }, 'misResponsivas', 'ver'),
    ).toBe(false);
    for (const action of ['generar', 'confirmarEntrega', 'anular'] as const) {
      const grant = { ...emptyPermissionMap(), responsivas: ['ver', action] };
      expect(validatePermissionMap(grant)).toEqual(grant);
      expect(validatePermissionMap({ ...grant, responsivas: [action] })).toBeNull();
      expect(validatePermissionMap({ ...grant, misResponsivas: ['ver', action] })).toBeNull();
      expect(validatePermissionMap({ ...grant, activos: ['ver', action] })).toBeNull();
      expect(sanitizePermissionMap({ responsivas: [action] }).responsivas).toEqual([]);
      expect(canonicalPermissionFromData({ ...profile, rol: 'admin' }, 'responsivas', action)).toBe(
        true,
      );
      expect(
        canonicalPermissionFromData({ ...profile, rol: 'admin' }, 'misResponsivas', action),
      ).toBe(false);
    }
  });
  it('USR-021 USR-031 USR-037 AUT-021 ARE-053 CAM-035 denies absent and malformed legacy maps while preserving known canonical actions', () => {
    expect(sanitizePermissionMap(undefined)).toEqual(emptyPermissionMap());
    expect(
      sanitizePermissionMap({
        categorias: ['editar'],
        fabricantes: ['ver', 'desconocido', 'crear'],
        modelosActivos: ['ver', 'ver', 'eliminar'],
        campus: ['crear'],
      }),
    ).toEqual({
      categorias: [],
      fabricantes: ['ver', 'crear'],
      modelosActivos: ['ver', 'eliminar'],
      campus: [],
      areas: [],
      activos: [],
      misResponsivas: [],
      responsivas: [],
      misMantenimientos: [],
      mantenimientos: [],
    });
  });

  it('USR-023 USR-033 CAM-037 requires the closed complete vocabulary without duplicates or missing view dependency', () => {
    expect(
      validatePermissionMap({
        categorias: ['ver', 'editar'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
        areas: [],
        activos: [],
        misResponsivas: [],
        responsivas: [],
        misMantenimientos: [],
        mantenimientos: [],
      }),
    ).toEqual({
      categorias: ['ver', 'editar'],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
      misResponsivas: [],
      responsivas: [],
      misMantenimientos: [],
      mantenimientos: [],
    });
    expect(
      validatePermissionMap({
        categorias: ['editar'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
        areas: [],
        activos: [],
        misResponsivas: [],
        responsivas: [],
        misMantenimientos: [],
        mantenimientos: [],
      }),
    ).toBeNull();
    expect(
      validatePermissionMap({ categorias: [], fabricantes: [], modelosActivos: [] }),
    ).toBeNull();
    expect(
      validatePermissionMap({
        categorias: ['ver', 'ver'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
        areas: [],
        activos: [],
        misResponsivas: [],
        responsivas: [],
        misMantenimientos: [],
        mantenimientos: [],
      }),
    ).toBeNull();
  });

  it('USR-025 grants administrators by role and users only through the canonical active map', () => {
    expect(
      canonicalPermissionFromData({ activo: true, rol: 'admin' }, 'categorias', 'eliminar'),
    ).toBe(true);
    expect(
      canonicalPermissionFromData(
        {
          activo: true,
          rol: 'usuario',
          permisos: {
            categorias: ['ver'],
            fabricantes: [],
            modelosActivos: [],
            campus: [],
            areas: [],
            activos: [],
            misResponsivas: [],
            responsivas: [],
            misMantenimientos: [],
            mantenimientos: [],
          },
        },
        'categorias',
        'ver',
      ),
    ).toBe(true);
    expect(
      canonicalPermissionFromData(
        {
          activo: false,
          rol: 'usuario',
          permisos: {
            categorias: ['ver'],
            fabricantes: [],
            modelosActivos: [],
            campus: [],
            areas: [],
            activos: [],
            misResponsivas: [],
            responsivas: [],
            misMantenimientos: [],
            mantenimientos: [],
          },
        },
        'categorias',
        'ver',
      ),
    ).toBe(false);
  });

  it('USR-038 ARE-054 rejects a four-module stale payload without converting the missing Areas entry into a removal', () => {
    expect(
      validatePermissionMap({
        categorias: ['ver'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
      }),
    ).toBeNull();
    expect(
      sanitizePermissionMap({
        categorias: [],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
      }).areas,
    ).toEqual([]);
  });
});
