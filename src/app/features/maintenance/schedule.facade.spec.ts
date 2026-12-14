import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { ScheduleGateway } from './schedule.gateway';
import { ScheduleFacade } from './schedule.facade';
import type { ScheduleRequest } from '../../../../functions/src/maintenance-schedule';

it('MAN-010 MAN-022 retries only the unconfirmed equipment with the original request ID', async () => {
  const rows = ['uno', 'dos'].map((id) => ({
    id,
    placa: id,
    nombre: id,
    areaId: 'a',
    area: 'A',
    custodio: null,
    visita: null,
  }));
  let lost = true;
  const save = vi.fn(async (req: Extract<ScheduleRequest, { operation: 'save' }>) => {
    if (req.activoId === 'dos' && lost) {
      lost = false;
      throw { code: 'functions/unavailable' };
    }
    return {
      ...rows.find((r) => r.id === req.activoId),
      avisoCorreo: req.activoId === 'dos' ? 'fallido' : 'simulado',
      visita: { id: req.activoId, fecha: req.fecha, version: 1 },
    };
  });
  const can = signal(true);
  TestBed.configureTestingModule({
    providers: [
      ScheduleFacade,
      {
        provide: AuthFacade,
        useValue: {
          can,
          user: signal({ uid: 'user', rol: 'usuario', areaIds: ['a'] }),
          revalidatePermissionDenial: vi.fn(),
        },
      },
      {
        provide: ScheduleGateway,
        useValue: {
          candidates: async () => rows,
          availability: async () => ({ revision: 0, franjas: [] }),
          save,
        },
      },
    ],
  });
  const vm = TestBed.inject(ScheduleFacade);
  TestBed.tick();
  await Promise.resolve();
  vm.select(['uno', 'dos'], true);
  vm.open('programar');
  await vm.chooseDate('2099-03-01');
  await vm.save('2099-03-01');
  expect([...vm.selected()]).toEqual(['dos']);
  expect(vm.failures()).toHaveLength(1);
  expect(vm.confirmed()).toEqual([{ placa: 'uno', aviso: 'Correo simulado. No se envió.' }]);
  vm.open('programar');
  await vm.chooseDate('2099-03-01');
  await vm.save('2099-03-01');
  expect(save.mock.calls.map(([input]) => input.activoId)).toEqual(['uno', 'dos', 'dos']);
  expect(save.mock.calls[1][0].solicitudId).toBe(save.mock.calls[2][0].solicitudId);
  expect(vm.confirmed()).toEqual([{ placa: 'dos', aviso: expect.stringContaining('rechazó') }]);
  expect(vm.failures()).toEqual([]);
  expect(vm.items().every((row) => row.visita?.version === 1)).toBe(true);
  vm.select(['uno'], true);
  can.set(false);
  TestBed.tick();
  expect(vm.selected().size).toBe(0);
  expect(vm.items()).toEqual([]);
  expect(vm.confirmed()).toEqual([]);
});

it('MAN-018 ignores late availability on a change of date, close or revocation', async () => {
  const can = signal(true);
  function deferred() {
    type Response = { revision: number; franjas: [] };
    let resolve!: (value: Response) => void;
    const promise = new Promise<Response>((done) => {
      resolve = done;
    });
    return { promise, resolve };
  }
  const first = deferred(),
    last = deferred();
  const availability = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce({ revision: 2, franjas: [] })
    .mockReturnValue(last.promise);
  TestBed.configureTestingModule({
    providers: [
      ScheduleFacade,
      {
        provide: AuthFacade,
        useValue: { can, user: signal({ uid: 'u', rol: 'usuario', areaIds: ['a'] }) },
      },
      {
        provide: ScheduleGateway,
        useValue: {
          candidates: async () => [{ id: 'uno', areaId: 'a', visita: null }],
          availability,
        },
      },
    ],
  });
  const vm = TestBed.inject(ScheduleFacade);
  TestBed.tick();
  await Promise.resolve();
  vm.select(['uno'], true);
  vm.open('programar');
  const old = vm.chooseDate('2099-03-01');
  await vm.chooseDate('2099-03-02');
  first.resolve({ revision: 0, franjas: [] });
  await old;
  expect(vm.hours()?.revision).toBe(2);
  expect(vm.ready()).toBe(false);
  const delayed = vm.chooseDate('2099-03-03');
  vm.close();
  expect(vm.loadingHours()).toBe(false);
  vm.open('programar');
  const denied = vm.chooseDate('2099-03-04');
  can.set(false);
  TestBed.tick();
  last.resolve({ revision: 0, franjas: [] });
  await Promise.all([delayed, denied]);
  expect(vm.hours()).toBeNull();
  expect(vm.dialog()).toBeNull();
  expect(vm.ready()).toBe(false);
});
