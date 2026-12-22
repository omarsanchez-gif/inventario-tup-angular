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

it('MAN-046 updates scheduling access independently of the general list and clears it on logout', () => {
  const user = signal<{ uid: string; rol: string } | null>({ uid: 'persona', rol: 'usuario' });
  const actions = signal(['ver', 'registrar']);
  const can = (module: string, action: string) =>
    module === 'mantenimientos' && actions().includes(action);
  const list = vi.fn().mockResolvedValue({ items: [], areas: [], total: 0, page: 1 });
  TestBed.configureTestingModule({
    providers: [
      GeneralMaintenanceFacade,
      { provide: AuthFacade, useValue: { user, can } },
      { provide: GeneralMaintenanceGateway, useValue: { list } },
    ],
  });
  const facade = TestBed.inject(GeneralMaintenanceFacade);
  TestBed.tick();
  expect(facade.canSchedule()).toBe(false);
  actions.set(['ver', 'programar']);
  TestBed.tick();
  expect(facade.canSchedule()).toBe(true);
  expect(list).toHaveBeenCalledTimes(1);
  actions.set(['ver']);
  expect(facade.canSchedule()).toBe(false);
  actions.set(['programar']);
  expect(facade.canSchedule()).toBe(false);
  actions.set(['ver', 'programar']);
  user.set(null);
  expect(facade.canSchedule()).toBe(false);
});

it('AUD-FUN-001 exige Registrar con avances, motivo y cobertura vigente al recibir la respuesta', async () => {
  const user = signal({ uid: 'usuario', rol: 'usuario', areaIds: ['a'] });
  const actions = signal(['ver', 'programar']);
  const can = (_: string, action: string) => actions().includes(action);
  let finish!: (v: object) => void;
  const cancel = vi.fn().mockImplementation(() => new Promise((resolve) => (finish = resolve)));
  const list = vi.fn().mockResolvedValue({ items: [], areas: [], total: 0, page: 1 });
  TestBed.configureTestingModule({
    providers: [
      GeneralMaintenanceFacade,
      { provide: AuthFacade, useValue: { user, can } },
      { provide: GeneralMaintenanceGateway, useValue: { list, cancel } },
    ],
  });
  const vm = TestBed.inject(GeneralMaintenanceFacade);
  TestBed.tick();
  const row = {
    id: 'cita',
    version: 2,
    areaId: 'a',
    area: 'QA',
    fecha: '2099-01-01',
    placa: 'PC',
    equipo: 'QA',
    custodio: null,
    versionActividades: 1,
  };
  expect(vm.canCancel({ ...row, versionActividades: 0 })).toBe(true);
  vm.openCancellation(row);
  expect(vm.cancellation()).toBeNull();
  actions.set(['ver', 'programar', 'registrar']);
  vm.openCancellation(row);
  vm.reason.set('  ');
  await vm.confirmCancellation();
  expect(cancel).not.toHaveBeenCalled();
  vm.reason.set(' Retiro ');
  const pending = vm.confirmCancellation();
  await vm.confirmCancellation();
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledWith(
    expect.objectContaining({ motivo: 'Retiro', versionActividades: 1 }),
  );
  user.update((u) => ({ ...u, areaIds: [] }));
  TestBed.tick();
  finish({ cancelada: true });
  await pending;
  expect(vm.notice()).toBe('');
  expect(vm.cancellation()).toBeNull();
});
