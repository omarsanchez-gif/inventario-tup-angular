import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ScheduleGateway } from './schedule.gateway';
import { InvitationFacade } from './invitation.facade';

it('MAN-026 ignores stale dates, navigation and late confirmations from an invalidated session', async () => {
  const view = {
    placa: 'QA',
    equipo: 'Laptop',
    fecha: '2099-09-12',
    hoy: '2099-09-10',
    respuesta: null,
  };
  let first!: (v: object) => void, slots!: (v: object) => void, save!: (v: object) => void;
  const invitation = vi
    .fn()
    .mockReturnValueOnce(new Promise((resolve) => (first = resolve)))
    .mockResolvedValueOnce(view)
    .mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
  const invitationSlots = vi
    .fn()
    .mockReturnValueOnce(new Promise((resolve) => (slots = resolve)))
    .mockResolvedValueOnce({ revision: 1, franjas: ['09:00-10:00'] });
  TestBed.configureTestingModule({
    providers: [
      InvitationFacade,
      { provide: AuthFacade, useValue: { revalidatePermissionDenial: vi.fn() } },
      { provide: ScheduleGateway, useValue: { invitation, invitationSlots } },
    ],
  });
  const vm = TestBed.inject(InvitationFacade);
  vm.load('0'.repeat(48));
  vm.load('a'.repeat(48));
  await Promise.resolve();
  first({ ...view, placa: 'Otra' });
  await Promise.resolve();
  expect(vm.view()?.placa).toBe('QA');
  vm.open('move');
  const late = vm.chooseDate('2099-09-15');
  await vm.chooseDate('2099-09-16');
  slots({ revision: 0, franjas: [] });
  await late;
  expect(vm.options()?.revision).toBe(1);
  expect(vm.ready()).toBe(false);
  vm.slot.set('09:00-10:00');
  const pending = vm.confirm();
  await vm.confirm();
  expect(invitation).toHaveBeenCalledTimes(3);
  TestBed.inject(SessionScope).invalidate();
  save({ ...view, respuesta: 'cambiada' });
  await pending;
  expect(vm.view()).toBeNull();
  expect(vm.dialog()).toBeNull();
  expect(vm.options()).toBeNull();
});
