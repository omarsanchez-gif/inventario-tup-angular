import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { InventoryImageCache } from './inventory-image-cache';
import { InventoryFacade } from './inventory.facade';
import { InventoryGateway, type InventoryView } from './inventory.gateway';

describe('ACT-021 miniaturas de Activos', () => {
  function setup() {
    const user = signal({ uid: 'u', rol: 'usuario', areaIds: ['a'] });
    const list = vi.fn(),
      areas = vi.fn(),
      detail = vi.fn(),
      thumbnails = vi.fn();
    const auth = { user, can: () => true, revalidatePermissionDenial: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        InventoryFacade,
        { provide: AuthFacade, useValue: auth },
        { provide: InventoryGateway, useValue: { list, areas, detail, thumbnails } },
      ],
    });
    const facade = TestBed.inject(InventoryFacade);
    const scope = TestBed.inject(SessionScope);
    async function load(keys: (string | undefined)[], view: InventoryView = 'activo') {
      list.mockResolvedValueOnce({
        items: keys.map((imagenClave, i) => ({ id: String(i), tieneImagen: true, imagenClave })),
      });
      await facade.load({ view, search: '' }, null, null, false);
      await Promise.resolve();
    }
    function respond(imagenClave?: string, id = '0') {
      thumbnails.mockResolvedValueOnce([{ ids: [id], webp: 'foto', imagenClave }]);
    }
    return { facade, scope, load, respond, user, detail, list, areas, thumbnails };
  }
  it('MOD-072 descarta resultados y opciones tardías después de filtrar e invalidar', async () => {
    const { facade, list } = setup();
    let settle!: (value: unknown) => void;
    const first = new Promise((resolve) => {
      settle = resolve;
    });
    const options = { categorias: [], fabricantes: [{ id: 'f', nombre: 'Marca' }] };
    const filter = { view: 'activo', search: '0005', includeFilters: true } as const;
    list.mockReturnValueOnce(first).mockResolvedValueOnce({ items: [], options, total: 0 });
    const pending = facade.load(filter, null, null, false);
    await facade.load({ ...filter, fabricanteId: 'f' }, null, null, false);
    settle({ items: [], total: 44, options: { categorias: [], fabricantes: [] } });
    await pending;
    expect(facade.page()?.total).toBe(0);
    expect(facade.choices()).toEqual(options);
    facade.clear();
    expect(facade.choices()).toBeUndefined();
  });
  it('ACT-023 recibe todas las opciones sin segunda llamada y respeta el filtro territorial', async () => {
    const { facade, list, areas } = setup();
    const options = [{ id: 'a', nombre: 'Prueba', campus: 'T' }];
    list.mockResolvedValueOnce({ items: [], areas: options }).mockResolvedValueOnce({ items: [] });
    const filter = { view: 'activo', search: '' } as const;
    await facade.load(filter, null, null, true);
    expect(list).toHaveBeenCalledWith(filter, null, true);
    expect(areas).not.toHaveBeenCalled();
    expect(facade.areas()).toEqual(options);
    areas.mockResolvedValueOnce({ areas: options });
    const filtered = { ...filter, areaId: 'a' };
    await facade.load(filtered, null, null, true);
    expect(list).toHaveBeenLastCalledWith(filtered, null, false);
    expect(areas).toHaveBeenCalledTimes(1);
    expect(facade.areas()).toEqual(options);
  });
  it('reutiliza la imagen entre bienes y ficha, y descarga solo los faltantes', async () => {
    const { load, respond, facade, detail, thumbnails } = setup();
    respond('a');
    await load(['a']);
    respond('b', '1');
    await load(['a', 'b', 'a']);
    expect(thumbnails).toHaveBeenLastCalledWith('activo', ['1']);
    expect(Object.keys(facade.images())).toEqual(['0', '1', '2']);
    detail.mockResolvedValue({ item: { id: 'otro', tieneImagen: true, imagenClave: 'a' } });
    await facade.load({ view: 'activo', search: '' }, 'otro', null, false);
    expect(facade.images()['otro']).toContain('foto');
    expect(thumbnails).toHaveBeenCalledTimes(2);
  });
  it('descarta otra versión, reintenta errores y evita guardar respuestas sin clave', async () => {
    const { load, respond, facade, thumbnails } = setup();
    respond('a');
    await load(['a']);
    respond('c');
    await load(['b']);
    expect(facade.images()).toEqual({});
    respond('b');
    await load(['b']);
    facade.hideImage('0');
    thumbnails.mockRejectedValueOnce(new Error('red'));
    await load(['b']);
    await vi.waitFor(() => expect(facade.imagesLoading()).toBe(false));
    respond();
    await load(['b']);
    expect(facade.images()['0']).toContain('foto');
    respond('b');
    await load(['b']);
    expect(thumbnails).toHaveBeenCalledTimes(6);
  });
  it('aísla Histórico, cobertura, revocación y cambio de sesión', async () => {
    const { load, respond, scope, user, thumbnails } = setup();
    respond('a');
    await load(['a']);
    respond();
    await load(['a'], 'historico');
    user.update((u) => ({ ...u, areaIds: ['b'] }));
    respond('a');
    await load(['a']);
    scope.reconcileCapabilities('admin', null, 'usuario', null);
    respond('a');
    await load(['a']);
    scope.invalidate();
    respond('a');
    await load(['a']);
    expect(thumbnails).toHaveBeenCalledTimes(5);
  });
  it('impide que una respuesta tardía repueble la caché', async () => {
    const { load, respond, facade, thumbnails, scope } = setup();
    let finish!: (v: unknown) => void;
    thumbnails.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await load(['a']);
    scope.invalidate();
    finish([{ ids: ['0'], webp: 'vieja', imagenClave: 'a' }]);
    await Promise.resolve();
    await Promise.resolve();
    expect(facade.images()).toEqual({});
    respond('a');
    await load(['a']);
    expect(thumbnails).toHaveBeenCalledTimes(2);
  });
  it('distingue al titular, descarta alternativas por daño y no cruza claves del mismo lote', async () => {
    const { load, facade, thumbnails } = setup();
    thumbnails.mockResolvedValueOnce([{ ids: ['0', '1'], webp: 'compartida', keys: ['a', 'b'] }]);
    await load(['a', 'b']);
    await load(['b', 'a']);
    expect(thumbnails).toHaveBeenCalledTimes(1);
    thumbnails.mockResolvedValueOnce([
      { ids: ['0'], webp: 'privada', imagenClave: 'c', individual: true, noCache: true },
      { ids: ['1'], webp: '', fallback: true },
    ]);
    await load(['c', 'd']);
    expect(facade.individual().has('0')).toBe(true);
    expect(facade.defaults().has('1')).toBe(true);
    thumbnails.mockResolvedValueOnce([{ ids: ['0'], webp: 'modelo', imagenClave: 'c' }]);
    await load(['c']);
    expect(facade.images()['0']).toContain('modelo');
    expect(facade.individual().size).toBe(0);
    expect(facade.defaults().size).toBe(0);
    expect(thumbnails).toHaveBeenCalledTimes(3);
  });
  it('conserva las 32 más recientes', () => {
    setup();
    const cache = TestBed.inject(InventoryImageCache);
    for (let i = 0; i < 32; i++) cache.set(String(i), 'url');
    expect(cache.get('0')).toBe('url');
    cache.set('32', 'url');
    expect(cache.get('1')).toBeUndefined();
    expect(cache.get('0')).toBe('url');
  });
});
