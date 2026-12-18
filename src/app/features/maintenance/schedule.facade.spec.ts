import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { ScheduleGateway } from './schedule.gateway';
import { ScheduleFacade } from './schedule.facade';
import { scheduleNotice } from './schedule-notice';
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
  expect(vm.notice()?.failures).toHaveLength(1);
  expect(vm.notice()?.confirmed).toEqual([
    { placa: 'uno', aviso: 'Correo simulado. No se envió.' },
  ]);
  expect(vm.notice()?.success).toBe(false);
  vm.open('programar');
  await vm.chooseDate('2099-03-01');
  await vm.save('2099-03-01');
  expect(save.mock.calls.map(([input]) => input.activoId)).toEqual(['uno', 'dos', 'dos']);
  expect(save.mock.calls[1][0].solicitudId).toBe(save.mock.calls[2][0].solicitudId);
  expect(vm.notice()?.confirmed).toEqual([
    { placa: 'dos', aviso: expect.stringContaining('rechazó') },
  ]);
  expect(vm.notice()?.failures).toEqual([]);
  expect(vm.notice()?.success).toBe(false);
  expect(vm.items().every((row) => row.visita?.version === 1)).toBe(true);
  vm.select(['uno'], true);
  can.set(false);
  TestBed.tick();
  expect(vm.selected().size).toBe(0);
  expect(vm.items()).toEqual([]);
  expect(vm.notice()).toBeNull();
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

describe('MAN-047 scheduling feedback', () => {
  const accepted = { placa: 'QA-A', status: 'aceptado' } as const;

  it('confirms only accepted mail and preserves the operation, date and slot', () => {
    const first = scheduleNotice('programar', '2099-03-01', '08:00-10:00', [accepted], []);
    expect(first).toMatchObject({
      success: true,
      heading: 'Invitación enviada',
      date: '2099-03-01',
      slot: '08:00-10:00',
      confirmed: [{ placa: 'QA-A', aviso: 'Mantenimiento programado' }],
    });
    const next = scheduleNotice('reprogramar', '2099-03-02', '', [accepted], []);
    expect(next.heading).toBe('Invitación enviada');
    expect(next.confirmed[0].aviso).toBe('Mantenimiento reprogramado');
    expect(next.slot).toBe('');
  });

  it.each([
    'simulado',
    'sin_custodio',
    'sin_destinatario',
    'deshabilitado',
    'procesando',
    'fallido',
    'incierto',
    'sin_registro',
  ] as const)('never reports %s as sent', (status) => {
    const result = scheduleNotice('programar', '2099-03-01', '', [{ placa: 'QA-B', status }], []);
    expect(result).toMatchObject({ heading: 'Mantenimiento programado', success: false, sent: 0 });
    expect(result.confirmed[0].aviso).toBeTruthy();
    expect(result.confirmed[0].aviso).not.toContain('Invitación enviada');
  });

  it('distinguishes a complete batch, mixed delivery and unconfirmed visits', () => {
    const complete = scheduleNotice(
      'programar',
      '2099-03-01',
      '',
      [accepted, { ...accepted, placa: 'QA-B' }],
      [],
    );
    expect(complete).toMatchObject({
      heading: 'Invitaciones enviadas',
      success: true,
      sent: 2,
      total: 2,
    });
    const mixed = scheduleNotice(
      'programar',
      '2099-03-01',
      '',
      [accepted, { placa: 'QA-B', status: 'sin_custodio' }],
      [],
    );
    expect(mixed).toMatchObject({
      heading: 'Envío parcial de invitaciones',
      success: false,
      sent: 1,
      total: 2,
    });
    expect(mixed.confirmed[0]).toEqual({ placa: 'QA-A', aviso: 'Invitación enviada' });
    expect(mixed.confirmed[1].aviso).toContain('Sin custodio');
    const partial = scheduleNotice('programar', '2099-03-01', '', [accepted], ['QA-B · Pendiente']);
    expect(partial).toMatchObject({
      heading: 'Programación parcial',
      success: false,
      sent: 1,
      total: 2,
    });
    expect(scheduleNotice('programar', '2099-03-01', '', [], ['QA-A · Pendiente'])).toMatchObject({
      heading: 'Programación sin confirmar',
      success: false,
      sent: 0,
      total: 1,
    });
  });
});
