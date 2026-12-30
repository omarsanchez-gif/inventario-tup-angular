import { TestBed } from '@angular/core/testing';

import { SessionScope } from '../../../core/auth/session-scope';
import { AuthFacade } from '../../../core/auth/auth.facade';
import type { InventoryAssetModel } from '../../../shared/models/inventory-asset-model';
import {
  emptyPermissionMap,
  type PermissionAction,
} from '../../../shared/models/catalog-permissions';
import { ASSET_MODELS_GATEWAY } from '../data/asset-models.gateway';
import { AssetModelsFacade } from './asset-models.facade';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

const model: InventoryAssetModel = {
  documentId: 'model-1',
  nombre: 'Modelo anterior',
  categoria: { documentId: 'category', nombre: 'Categoría', activo: true },
  fabricante: { documentId: 'manufacturer', nombre: 'Fabricante', activo: true },
  modeloNo: null,
  notas: null,
  activo: true,
  tieneImagen: false,
  imagenVersion: null,
  fechaCreacion: '2026-11-10T12:00:00.000Z',
  fechaActualizacion: '2026-11-10T12:00:00.000Z',
};

describe('AssetModelsFacade save recovery', () => {
  it('MOD-067 reuses the total only within the current cursor chain and session', async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ items: [model], next: ['token'], catalogTotal: 736 })
      .mockResolvedValueOnce({ items: [model], next: ['more'], catalogTotal: null })
      .mockResolvedValueOnce({ items: [model], next: null, catalogTotal: 737, matchTotal: 1 });
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: { list } },
        { provide: AuthFacade, useValue: { can: () => true } },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    await facade.load();
    expect(facade.catalogTotal()).toBe(736);
    await facade.load(2);
    expect(facade.catalogTotal()).toBe(736);
    facade.setQuery('otro');
    expect(facade.catalogTotal()).toBeNull();
    await facade.load(2);
    expect(list).toHaveBeenCalledTimes(2);
    await facade.load();
    expect(facade.catalogTotal()).toBe(737);
    expect(facade.matchTotal()).toBe(1);
    TestBed.inject(SessionScope).invalidate();
    expect(facade.matchTotal()).toBeNull();
    expect(facade.catalogTotal()).toBeNull();
  });

  it('CA-19 ignores a superseded query and navigates a bound cursor in both directions', async () => {
    const slow = deferred<{ items: InventoryAssetModel[] }>();
    const list = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce({ items: [model], next: ['token'] })
      .mockResolvedValueOnce({ items: [], next: null })
      .mockResolvedValueOnce({ items: [model], next: ['token'] });
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: { list } },
        { provide: AuthFacade, useValue: { can: () => true } },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    facade.setQuery('mo');
    const first = facade.load();
    facade.setQuery('modelo');
    await facade.load();
    slow.resolve({ items: [] });
    await first;
    expect(facade.models()).toEqual([model]);
    await facade.load(2);
    expect(list).toHaveBeenLastCalledWith('modelo', ['token']);
    expect(facade.page()).toBe(2);
    await facade.load(1);
    expect(list).toHaveBeenLastCalledWith('modelo', null);
    expect(facade.hasNext()).toBe(true);
  });
  it('MOD-061 keeps a pending edit saving when an unrelated delete grant is revoked', async () => {
    const update = deferred<void>();
    const allowed = new Set<PermissionAction>(['ver', 'editar', 'eliminar']);
    const gateway = {
      list: vi.fn().mockResolvedValue({ items: [model] }),
      catalogs: vi.fn(),
      create: vi.fn(),
      update: vi.fn(() => update.promise),
      setStatus: vi.fn(),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: {
            can: vi.fn((_module: string, action: PermissionAction) => allowed.has(action)),
            revalidatePermissionDenial: vi.fn(),
          },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    const session = TestBed.inject(SessionScope);
    const mutation = facade.save({
      documentId: model.documentId,
      nombre: model.nombre,
      categoriaId: model.categoria.documentId,
      fabricanteId: model.fabricante.documentId,
      modeloNo: null,
      notas: null,
    });
    await Promise.resolve();
    allowed.delete('eliminar');
    session.reconcileCapabilities(
      'usuario',
      { ...emptyPermissionMap(), modelosActivos: ['ver', 'editar', 'eliminar'] },
      'usuario',
      { ...emptyPermissionMap(), modelosActivos: ['ver', 'editar'] },
    );
    expect(facade.saving()).toBe(true);
    update.resolve();
    await expect(mutation).resolves.toMatchObject({ documentId: model.documentId });
    expect(facade.saving()).toBe(false);
  });
  it('MOD-041 preserves the confirmed document id when refreshing the list fails', async () => {
    const gateway = {
      list: vi.fn().mockRejectedValue(new Error('injected read failure')),
      catalogs: vi.fn(),
      create: vi.fn().mockResolvedValue('created-model'),
      update: vi.fn(),
      setStatus: vi.fn(),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: {
            can: vi.fn().mockReturnValue(true),
            revalidatePermissionDenial: vi.fn().mockResolvedValue(false),
          },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);

    const result = await facade.save({
      nombre: 'Modelo confirmado',
      categoriaId: 'category',
      fabricanteId: 'manufacturer',
      modeloNo: null,
      notas: null,
    });

    expect(result).toEqual({
      documentId: 'created-model',
      dataSaved: true,
      listRefreshed: false,
    });
    expect(facade.error()).toContain('quedó guardado');
    expect(gateway.create).toHaveBeenCalledOnce();
  });

  it('MOD-045 keeps private state empty when save reload finishes after logout', async () => {
    const list = deferred<{ items: readonly InventoryAssetModel[] }>();
    const gateway = {
      list: vi.fn().mockReturnValue(list.promise),
      catalogs: vi.fn(),
      create: vi.fn().mockResolvedValue('created-model'),
      update: vi.fn(),
      setStatus: vi.fn(),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: {
            can: vi.fn().mockReturnValue(true),
            revalidatePermissionDenial: vi.fn().mockResolvedValue(false),
          },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    const session = TestBed.inject(SessionScope);
    const save = facade.save({
      nombre: 'Modelo',
      categoriaId: 'category',
      fabricanteId: 'manufacturer',
      modeloNo: null,
      notas: null,
    });
    await Promise.resolve();

    session.invalidate();
    list.resolve({ items: [model] });

    await expect(save).resolves.toBeNull();
    expect(facade.models()).toEqual([]);
    expect(facade.success()).toBeNull();
  });

  it('MOD-045 ignores a mutate reload that completes after session invalidation', async () => {
    const list = deferred<{ items: readonly InventoryAssetModel[] }>();
    const gateway = {
      list: vi.fn().mockReturnValue(list.promise),
      catalogs: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      setStatus: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: {
            can: vi.fn().mockReturnValue(true),
            revalidatePermissionDenial: vi.fn().mockResolvedValue(false),
          },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    const session = TestBed.inject(SessionScope);
    const mutation = facade.setStatus(model);
    await Promise.resolve();

    session.invalidate();
    list.resolve({ items: [{ ...model, activo: false }] });

    await expect(mutation).resolves.toBe(false);
    expect(facade.models()).toEqual([]);
    expect(facade.success()).toBeNull();
  });

  it('MOD-045 does not mix the old reload into a different user generation', async () => {
    const list = deferred<{ items: readonly InventoryAssetModel[] }>();
    const gateway = {
      list: vi.fn().mockReturnValue(list.promise),
      catalogs: vi.fn(),
      create: vi.fn().mockResolvedValue('created-model'),
      update: vi.fn(),
      setStatus: vi.fn(),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: {
            can: vi.fn().mockReturnValue(true),
            revalidatePermissionDenial: vi.fn().mockResolvedValue(false),
          },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);
    const session = TestBed.inject(SessionScope);
    const save = facade.save({
      nombre: 'Modelo',
      categoriaId: 'category',
      fabricanteId: 'manufacturer',
      modeloNo: null,
      notas: null,
    });
    await Promise.resolve();

    session.invalidate();
    session.invalidate();
    list.resolve({ items: [model] });

    await expect(save).resolves.toBeNull();
    expect(facade.models()).toEqual([]);
  });

  it('MOD-055 revalidates a permission denial raised by the post-save listing', async () => {
    const denial = { code: 'functions/permission-denied' };
    const revalidatePermissionDenial = vi.fn().mockResolvedValue(true);
    const gateway = {
      list: vi.fn().mockRejectedValue(denial),
      catalogs: vi.fn(),
      create: vi.fn().mockResolvedValue('created-model'),
      update: vi.fn(),
      setStatus: vi.fn(),
      delete: vi.fn(),
      setImage: vi.fn(),
      removeImage: vi.fn(),
      imageAccess: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        AssetModelsFacade,
        { provide: ASSET_MODELS_GATEWAY, useValue: gateway },
        {
          provide: AuthFacade,
          useValue: { can: vi.fn().mockReturnValue(true), revalidatePermissionDenial },
        },
      ],
    });
    const facade = TestBed.inject(AssetModelsFacade);

    await expect(
      facade.save({
        nombre: 'Modelo confirmado',
        categoriaId: 'category',
        fabricanteId: 'manufacturer',
        modeloNo: null,
        notas: null,
      }),
    ).resolves.toMatchObject({ documentId: 'created-model', listRefreshed: false });
    expect(revalidatePermissionDenial).toHaveBeenCalledWith(denial);
  });
});
