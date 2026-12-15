import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { PersonalMaintenanceFacade } from './personal.facade';
import { GeneralMaintenanceGateway } from './general.gateway';

it('MAN-036 rejects delayed personal pages across searches, accounts and revocation, then retries safely', async () => {
  const user = signal({ uid: 'primero', rol: 'usuario', areaIds: [] }),
    can = signal(true);
  const empty = { items: [], total: 0, page: 1 };
  const previous = { items: [{ placa: 'privado' }], total: 1, page: 1 };
  let finish!: (value: object) => void;
  const delayed = () => new Promise((resolve) => (finish = resolve));
  const mine = vi.fn().mockImplementationOnce(delayed).mockResolvedValue(empty);
  const revalidatePermissionDenial = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      PersonalMaintenanceFacade,
      { provide: AuthFacade, useValue: { user, can, revalidatePermissionDenial } },
      { provide: GeneralMaintenanceGateway, useValue: { mine } },
    ],
  });
  const vm = TestBed.inject(PersonalMaintenanceFacade);
  TestBed.tick();
  expect(mine).toHaveBeenCalledWith({
    operation: 'listMine',
    vista: 'programadas',
    page: 1,
    search: '',
  });
  vm.change({ vista: 'realizadas', search: 'otro' });
  await Promise.resolve();
  finish(previous);
  await Promise.resolve();
  expect(vm.result()).toEqual(empty);
  mine.mockImplementationOnce(delayed);
  vm.refresh();
  user.update((v) => ({ ...v, uid: 'segundo' }));
  TestBed.tick();
  await Promise.resolve();
  finish(previous);
  await Promise.resolve();
  expect(vm.result()).toEqual(empty);
  expect(vm.filters().search).toBe('');
  mine.mockRejectedValueOnce(new Error('offline'));
  vm.refresh();
  await Promise.resolve();
  expect(vm.error()).toBeTruthy();
  expect(vm.result()).toBeNull();
  vm.refresh();
  await Promise.resolve();
  expect(vm.result()).toEqual(empty);
  expect(vm.error()).toBe('');
  mine.mockImplementationOnce(delayed);
  vm.refresh();
  can.set(false);
  TestBed.tick();
  finish(previous);
  await Promise.resolve();
  expect(vm.result()).toBeNull();
  expect(vm.loading()).toBe(false);
});
