import type {
  HoursRequest,
  WeeklyHours,
  AvailableHours,
} from '../../../../functions/src/maintenance-hours';
import type {
  InvitationOptions,
  InvitationRequest,
  InvitationView,
} from '../../../../functions/src/maintenance-invitation';
import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { stagingCallable } from '../../core/firebase/catalog-read-callable';
import type {
  ScheduleCandidate,
  ScheduleConfirmation,
  ScheduleRequest,
} from '../../../../functions/src/maintenance-schedule';
@Injectable({ providedIn: 'root' })
export class ScheduleGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async invitation(input: Exclude<InvitationRequest, { operation: 'invitationSlots' }>) {
    return (
      await stagingCallable<typeof input, InvitationView>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
  async invitationSlots(invitacionId: string, fecha: string) {
    return (
      await stagingCallable<InvitationRequest, InvitationOptions>(
        this.functions,
        'manageMaintenanceSchedule',
      )({ operation: 'invitationSlots', invitacionId, fecha })
    ).data;
  }
  async hours(input: Exclude<HoursRequest, { operation: 'availability' }>) {
    return (
      await stagingCallable<typeof input, WeeklyHours>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
  async availability(fecha: string) {
    return (
      await stagingCallable<HoursRequest, AvailableHours>(
        this.functions,
        'manageMaintenanceSchedule',
      )({ operation: 'availability', fecha })
    ).data;
  }
  async candidates() {
    return (
      await stagingCallable<{ operation: 'candidates' }, { items: ScheduleCandidate[] }>(
        this.functions,
        'manageMaintenanceSchedule',
      )({ operation: 'candidates' })
    ).data.items;
  }
  async save(input: Extract<ScheduleRequest, { operation: 'save' }>) {
    return (
      await stagingCallable<typeof input, ScheduleConfirmation>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
}
