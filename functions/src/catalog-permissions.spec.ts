import { describe, expect, it } from 'vitest';

import {
  canonicalPermissionFromData,
  emptyPermissionMap,
  sanitizePermissionMap,
  validatePermissionMap,
} from './catalog-permissions.js';

describe('catalog permissions', () => {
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
      }),
    ).toEqual({
      categorias: ['ver', 'editar'],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
    });
    expect(
      validatePermissionMap({
        categorias: ['editar'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
        areas: [],
        activos: [],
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
