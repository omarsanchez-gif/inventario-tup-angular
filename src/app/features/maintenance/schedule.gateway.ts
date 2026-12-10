import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { stagingCallable } from '../../core/firebase/catalog-read-callable';
import type {
  ScheduleEquipment,
  ScheduleRequest,
} from '../../../../functions/src/maintenance-schedule';
@Injectable({ providedIn: 'root' })
export class ScheduleGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async request(input: ScheduleRequest) {
    return (
      await stagingCallable<ScheduleRequest, ScheduleEquipment>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
}
