import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  emptyActivities,
  type ActivityRecord,
} from '../../../../functions/src/maintenance-activities';
import type { ClosureRequest } from '../../../../functions/src/maintenance-closure';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { GeneralMaintenanceFacade } from './general.facade';
import { GeneralMaintenanceGateway } from './general.gateway';
import { ClosureFacade } from './closure.facade';

it('MAN-029 MAN-050 retains a retry id and ignores a late closure response after losing the area', async () => {
  const user = signal({ uid: 'qa', rol: 'usuario', areaIds: ['area'] });
  const capture: ActivityRecord = {
    versionActividades: 2,
    actividades: emptyActivities().map((a) => ({ ...a, estado: 'realizada' })),
  };
  let finish!: () => void,
    first = true;
  const closure = vi.fn(async (input: ClosureRequest) => {
    if (input.operation !== 'closeVisit') throw Error('unexpected operation');
    if (first) {
      first = false;
      throw Error('offline');
    }
    await new Promise<void>((resolve) => {
      finish = resolve;
    });
    return {
      ...capture,
      version: 4,
      fechaRealizada: input.fechaRealizada,
      observaciones: '',
      tecnico: 'QA',
      hallazgos: [],
    };
  });
  const refresh = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      ClosureFacade,
      {
        provide: AuthFacade,
        useValue: { user, can: () => true, revalidatePermissionDenial: async () => undefined },
      },
      { provide: GeneralMaintenanceFacade, useValue: { refresh } },
      {
        provide: GeneralMaintenanceGateway,
        useValue: { activities: async () => capture, closure },
      },
    ],
  });
  const vm = TestBed.inject(ClosureFacade);
  TestBed.tick();
  await vm.open({
    id: 'visita',
    placa: 'QA',
    fecha: '2026-01-01',
    areaId: 'area',
    area: 'QA',
    equipo: 'Lab',
    version: 3,
    custodio: null,
  });
  expect(vm.canClose()).toBe(true);
  vm.changeFinding(0, '  ');
  expect(vm.canClose()).toBe(false);
  vm.changeFinding(0, null);
  await vm.submit();
  expect(vm.error()).toBeTruthy();
  expect(vm.confirmation()).toBeNull();
  const pending = vm.submit();
  await vm.submit();
  expect(vm.confirmation()).toBeNull();
  expect(closure).toHaveBeenCalledTimes(2);
  expect(closure.mock.calls[0]).toEqual(closure.mock.calls[1]);
  user.update((u) => ({ ...u, areaIds: [] }));
  TestBed.tick();
  finish();
  await pending;
  expect(vm.row()).toBeNull();
  expect(vm.notice()).toBe('');
  expect(vm.confirmation()).toBeNull();
  expect(refresh).not.toHaveBeenCalled();
});

it('MAN-043 MAN-050 requires an explicit declaration for a fresh visit, resets on cancel and never replaces saved answers', async () => {
  const record: ActivityRecord = { versionActividades: 0, actividades: emptyActivities() };
  const closure = vi.fn(async (request: ClosureRequest) => {
    if (request.operation !== 'closeVisit') throw Error();
    return {
      ...record,
      version: 2,
      versionActividades: 1,
      hallazgos: [],
      observaciones: '',
      tecnico: 'QA',
      fechaRealizada: request.fechaRealizada,
    };
  });
  const refresh = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      ClosureFacade,
      {
        provide: AuthFacade,
        useValue: { user: signal({ uid: 'qa', rol: 'admin' }), can: () => true },
      },
      { provide: GeneralMaintenanceFacade, useValue: { refresh } },
      {
        provide: GeneralMaintenanceGateway,
        useValue: { activities: async () => ({ ...record }), closure },
      },
    ],
  });
  const vm = TestBed.inject(ClosureFacade),
    row = {
      id: 'v',
      placa: 'QA',
      fecha: '2026-01-01',
      areaId: 'area',
      area: 'Área',
      equipo: 'Lab',
      version: 1,
      custodio: null,
    };
  await vm.open(row);
  expect(vm.quick()).toBe(true);
  expect(vm.canClose()).toBe(false);
  await vm.submit();
  vm.confirmedAll.set(true);
  vm.date.set('2099-01-01');
  await vm.submit();
  vm.dismiss();
  expect(vm.confirmation()).toBeNull();
  await vm.open(row);
  expect(vm.confirmedAll()).toBe(false);
  expect(closure).not.toHaveBeenCalled();
  vm.confirmedAll.set(true);
  vm.observations.set('Equipo listo');
  vm.changeFinding(0, 'hallazgo');
  expect(vm.findings()).toEqual([]);
  await vm.submit();
  expect(closure).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      operation: 'closeVisit',
      sinAnomalias: true,
      versionActividades: 0,
      hallazgos: [],
      observaciones: 'Equipo listo',
    }),
  );
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(vm.confirmation()).toEqual({
    placa: 'QA',
    fechaRealizada: vm.date(),
    correo: 'Sin registro del aviso.',
  });
  record.versionActividades = 1;
  await vm.open(row);
  expect(vm.confirmation()).toBeNull();
  expect(vm.quick()).toBe(false);
  vm.confirmedAll.set(true);
  await vm.submit();
  expect(closure).toHaveBeenCalledTimes(1);
});

describe('MAN-050 closure confirmation', () => {
  const row = {
    id: 'visit',
    placa: 'QA-8',
    fecha: '2026-01-01',
    areaId: 'area',
    area: 'Área',
    equipo: 'Lab',
    version: 1,
    custodio: null,
  };
  const completed: ActivityRecord = {
    versionActividades: 1,
    actividades: emptyActivities().map((a) => ({ ...a, estado: 'realizada' })),
  };

  async function submit(closure: () => Promise<unknown>) {
    TestBed.configureTestingModule({
      providers: [
        ClosureFacade,
        {
          provide: AuthFacade,
          useValue: {
            user: signal({ uid: 'qa', rol: 'admin' }),
            can: () => true,
            revalidatePermissionDenial: async () => undefined,
          },
        },
        { provide: GeneralMaintenanceFacade, useValue: { refresh: vi.fn() } },
        {
          provide: GeneralMaintenanceGateway,
          useValue: { activities: async () => completed, closure },
        },
      ],
    });
    const vm = TestBed.inject(ClosureFacade);
    await vm.open(row);
    vm.date.set('2026-01-02');
    await vm.submit();
    return vm;
  }

  it.each([
    ['aceptado', 'Aviso aceptado por el servicio de correo.'],
    ['sin_custodio', 'Sin custodio. No se envió correo.'],
    [
      'sin_destinatario',
      'Sin destinatario activo con correo institucional válido. No se envió correo.',
    ],
    ['deshabilitado', 'Envío de correo deshabilitado.'],
    ['simulado', 'Correo simulado. No se envió.'],
    ['procesando', 'Aviso en proceso.'],
    ['fallido', 'El servicio rechazó el aviso. La visita se conservó.'],
    ['incierto', 'Envío sin confirmar. La visita se conservó.'],
    ['sin_registro', 'Sin registro del aviso.'],
  ])(
    'keeps the confirmed visit independent from mail status %s until access is revoked',
    async (avisoCorreo, correo) => {
      const vm = await submit(async () => ({
        ...completed,
        fechaRealizada: '2026-01-02',
        avisoCorreo,
        tecnico: 'QA',
        observaciones: 'Privado',
        hallazgos: [],
        version: 2,
      }));
      expect(vm.row()).toBeNull();
      expect(vm.confirmation()).toEqual({ placa: row.placa, fechaRealizada: '2026-01-02', correo });
      expect(vm.notice()).toBe('');
      TestBed.inject(SessionScope).reconcileCapabilities('admin', null, 'usuario', null);
      expect(vm.confirmation()).toBeNull();
    },
  );

  it('never announces success for a conflicting version', async () => {
    const vm = await submit(async () => {
      throw Object.assign(new Error(), { code: 'functions/failed-precondition' });
    });
    expect(vm.notice()).toContain('La visita cambió');
    expect(vm.confirmation()).toBeNull();
  });
});
