import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { ResponsivasFacade } from './responsivas.facade';
import { ResponsivasGateway } from './responsivas.gateway';

describe('RESP-010 consulta general', () => {
  function setup() {
    const user = signal({ uid: 'u', rol: 'usuario', areaIds: ['a'] });
    const allowed = signal(true);
    const list = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const detail = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        ResponsivasFacade,
        {
          provide: AuthFacade,
          useValue: { user, can: allowed, revalidatePermissionDenial: vi.fn() },
        },
        { provide: ResponsivasGateway, useValue: { list, detail } },
      ],
    });
    const facade = TestBed.inject(ResponsivasFacade);
    TestBed.tick();
    return { facade, user, allowed, list, detail };
  }
  it('descarta la lista obsoleta y limpia el detalle al cambiar de área', async () => {
    const { facade, user, list, detail } = setup();
    let resolveList!: (value: object) => void;
    list.mockReturnValueOnce(new Promise((resolve) => (resolveList = resolve)));
    const first = facade.list();
    list.mockResolvedValueOnce({ items: [], total: 1 });
    await facade.list();
    resolveList({ total: 58 });
    await first;
    expect(facade.results()?.total).toBe(1);
    let resolveDetail!: (value: object) => void;
    detail.mockReturnValueOnce(new Promise((resolve) => (resolveDetail = resolve)));
    const pending = facade.open('uno');
    user.update((u) => ({ ...u, areaIds: ['b'] }));
    TestBed.tick();
    resolveDetail({ receptor: 'anterior' });
    await pending;
    expect(facade.selected()).toBe('');
    expect(facade.detail()).toBeNull();
  });
  it('impide consultas con fechas invertidas o permiso retirado', async () => {
    const { facade, allowed, list } = setup();
    facade.change({ desde: '2026-12-08', hasta: '2026-12-07' });
    expect(facade.error()).toContain('fecha inicial');
    expect(list).toHaveBeenCalledTimes(1);
    allowed.set(false);
    TestBed.tick();
    await facade.list();
    expect(list).toHaveBeenCalledTimes(1);
    expect(facade.results()).toBeNull();
    expect(facade.filters().desde).toBe('');
  });
});
