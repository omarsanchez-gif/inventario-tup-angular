import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { GeneralMaintenanceGateway } from '../maintenance/general.gateway';
import { InventoryFacade } from './inventory.facade';
import { MaintenanceHistoryFacade } from './maintenance-history.facade';

function setup() {
  const user = signal({ uid: 'uno', rol: 'usuario', areaIds: ['a'] });
  const item = signal({ id: 'pc', tipoEstado: 'deployable' });
  const can = signal(true),
    revalidatePermissionDenial = vi.fn();
  const empty = { programada: null, items: [], total: 0, page: 1 };
  const history = vi.fn().mockResolvedValue(empty);
  TestBed.configureTestingModule({
    providers: [
      MaintenanceHistoryFacade,
      { provide: InventoryFacade, useValue: { item } },
      { provide: AuthFacade, useValue: { user, can, revalidatePermissionDenial } },
      { provide: GeneralMaintenanceGateway, useValue: { history } },
    ],
  });
  const vm = TestBed.inject(MaintenanceHistoryFacade);
  TestBed.tick();
  return { vm, user, item, can, history, empty, revalidatePermissionDenial };
}

it('MAN-040 loads only on demand, retries the failed page and clears results on collapse', async () => {
  const { vm, can, history, empty, revalidatePermissionDenial } = setup();
  expect(history).not.toHaveBeenCalled();
  await vm.load();
  expect(history).toHaveBeenCalledWith({
    operation: 'assetHistory',
    activoId: 'pc',
    view: 'activo',
    page: 1,
  });
  expect(vm.result()).toEqual(empty);
  const error = new Error('offline');
  history.mockRejectedValueOnce(error);
  await vm.load(2);
  expect(vm.error()).toBe(true);
  expect(vm.result()).toBeNull();
  expect(revalidatePermissionDenial).toHaveBeenCalledWith(error);
  await vm.load();
  expect(history).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  expect(vm.error()).toBe(false);
  vm.close();
  expect(vm.result()).toBeNull();
  can.set(false);
  await vm.load();
  expect(history).toHaveBeenCalledTimes(3);
});

it('MAN-040 drops stale pages after switching assets, areas, users, permissions or sessions', async () => {
  const { vm, item, user, can, history } = setup();
  const session = TestBed.inject(SessionScope);
  for (const change of [
    () => item.set({ id: 'otra', tipoEstado: 'archived' }),
    () => user.update((u) => ({ ...u, areaIds: ['b'] })),
    () => user.update((u) => ({ ...u, uid: 'dos' })),
    () => session.invalidate(),
    () => can.set(false),
  ]) {
    let finish!: (value: object) => void;
    history.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const loading = vm.load();
    expect(vm.loading()).toBe(true);
    change();
    TestBed.tick();
    finish({ total: 1, items: [{ observaciones: 'privado' }] });
    await loading;
    expect(vm.result()).toBeNull();
    expect(vm.loading()).toBe(false);
    expect(vm.expanded()).toBe(false);
  }
  expect(history).toHaveBeenCalledWith({
    operation: 'assetHistory',
    activoId: 'otra',
    view: 'historico',
    page: 1,
  });
});
