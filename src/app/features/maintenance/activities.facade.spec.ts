import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  emptyActivities,
  type ActivityRecord,
  type ActivityRequest,
} from '../../../../functions/src/maintenance-activities';
import { AuthFacade } from '../../core/auth/auth.facade';
import { GeneralMaintenanceGateway } from './general.gateway';
import { ActivitiesFacade } from './activities.facade';

it('MAN-012 preserves the retry ID and discards a late read when coverage changes', async () => {
  const user = signal({ uid: 'tecnico', rol: 'usuario', areaIds: ['area'] });
  const before = { versionActividades: 0, actividades: emptyActivities() };
  let fail = true,
    delay = false,
    finish!: (record: ActivityRecord) => void;
  const activities = vi.fn(async (request: ActivityRequest) => {
    if (request.operation === 'readActivities') {
      if (delay) return new Promise<ActivityRecord>((resolve) => (finish = resolve));
      return before;
    }
    if (fail) {
      fail = false;
      throw new Error('Respuesta perdida');
    }
    return { versionActividades: 1, actividades: request.actividades };
  });
  TestBed.configureTestingModule({
    providers: [
      ActivitiesFacade,
      {
        provide: AuthFacade,
        useValue: { user, can: () => true, revalidatePermissionDenial: async () => undefined },
      },
      { provide: GeneralMaintenanceGateway, useValue: { activities } },
    ],
  });
  const vm = TestBed.inject(ActivitiesFacade);
  const row = {
    id: 'visita',
    placa: 'QA',
    equipo: 'Lab',
    area: 'Lab',
    areaId: 'area',
    custodio: null,
    fecha: '2099-03-20',
  };
  TestBed.tick();
  await vm.open(row);
  vm.change('limpieza', { estado: 'realizada' });
  await vm.save();
  expect(vm.error()).toBeTruthy();
  await vm.save();
  expect(activities.mock.calls[1]).toEqual(activities.mock.calls[2]);
  expect(vm.visit()).toBeNull();
  delay = true;
  const late = vm.open(row);
  user.update((v) => ({ ...v, areaIds: [] }));
  TestBed.tick();
  finish(before);
  await late;
  expect(vm.visit()).toBeNull();
  expect(vm.draft()).toEqual([]);
  expect(vm.notice()).toBe('');
});
