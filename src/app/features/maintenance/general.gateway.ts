import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { stagingCallable } from '../../core/firebase/catalog-read-callable';
import type { VisitFilters, VisitList } from '../../../../functions/src/maintenance-overview';
@Injectable({ providedIn: 'root' })
export class GeneralMaintenanceGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async list(filters: VisitFilters) {
    return (
      await stagingCallable<VisitFilters, VisitList>(
        this.functions,
        'listMaintenanceVisits',
      )(filters)
    ).data;
  }
}
