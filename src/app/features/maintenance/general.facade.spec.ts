import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { GeneralMaintenanceFacade } from './general.facade';
import { GeneralMaintenanceGateway } from './general.gateway';

it('MAN-007 discards a response from the previous area and clears results on revocation', async () => {
  const user = signal({ uid: 'usuario', rol: 'usuario', areaIds: ['anterior'] });
  const can = signal(true);
  let finish!: (value: object) => void;
  const list = vi
    .fn()
    .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    .mockResolvedValue({ items: [], areas: [], total: 0, page: 1, sinAreas: true });
  TestBed.configureTestingModule({
    providers: [
      GeneralMaintenanceFacade,
      { provide: AuthFacade, useValue: { user, can } },
      { provide: GeneralMaintenanceGateway, useValue: { list } },
    ],
  });
  const facade = TestBed.inject(GeneralMaintenanceFacade);
  TestBed.tick();
  user.update((u) => ({ ...u, areaIds: [] }));
  TestBed.tick();
  await Promise.resolve();
  finish({
    items: [{ id: 'anterior' }],
    areas: [{ id: 'anterior', nombre: 'Área anterior' }],
    total: 1,
    page: 1,
  });
  await Promise.resolve();
  expect(facade.result()?.sinAreas).toBe(true);
  expect(facade.areas()).toEqual([]);
  can.set(false);
  TestBed.tick();
  expect(facade.result()).toBeNull();
  expect(list).toHaveBeenCalledTimes(2);
});
