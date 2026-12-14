import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { stagingCallable } from '../../core/firebase/catalog-read-callable';
import type {
  VisitFilters,
  VisitList,
  VisitPdfRequest,
  VisitPdfResult,
} from '../../../../functions/src/maintenance-overview';
import type {
  ActivityRequest,
  ActivityRecord,
} from '../../../../functions/src/maintenance-activities';
@Injectable({ providedIn: 'root' })
export class GeneralMaintenanceGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async pdf(input: VisitPdfRequest) {
    return (
      await stagingCallable<VisitPdfRequest, VisitPdfResult>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
  async activities(input: ActivityRequest) {
    return (
      await stagingCallable<ActivityRequest, ActivityRecord>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
  async list(filters: VisitFilters) {
    return (
      await stagingCallable<VisitFilters, VisitList>(
        this.functions,
        'listMaintenanceVisits',
      )(filters)
    ).data;
  }
}
