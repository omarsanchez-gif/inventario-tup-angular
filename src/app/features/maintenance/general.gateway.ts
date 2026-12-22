import { inject, Injectable } from '@angular/core';
import type { ClosureRequest, ClosureDetails } from '../../../../functions/src/maintenance-closure';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { stagingCallable } from '../../core/firebase/catalog-read-callable';
import type {
  AssetHistoryRequest,
  AssetMaintenanceHistory,
  PersonalVisitFilters,
  PersonalVisitList,
  CancelVisit,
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
  async cancel(input: CancelVisit) {
    return (
      await stagingCallable<CancelVisit, { cancelada: true }>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
  async closure(input: ClosureRequest) {
    return (
      await stagingCallable<ClosureRequest, ClosureDetails>(
        this.functions,
        'manageMaintenanceSchedule',
      )(input)
    ).data;
  }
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
  async history(request: AssetHistoryRequest) {
    return (
      await stagingCallable<AssetHistoryRequest, AssetMaintenanceHistory>(
        this.functions,
        'listMaintenanceVisits',
      )(request)
    ).data;
  }
  async mine(filters: PersonalVisitFilters) {
    return (
      await stagingCallable<PersonalVisitFilters, PersonalVisitList>(
        this.functions,
        'listMaintenanceVisits',
      )(filters)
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
