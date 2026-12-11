import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { formatVisitDate } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceFacade } from './general.facade';
import { ActivitiesFacade } from './activities.facade';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import {
  activities,
  maxObservationLength,
  type ActivityId,
} from '../../../../functions/src/maintenance-activities';
@Component({
  imports: [AppPagination, AppDialog, AppIcon],
  providers: [GeneralMaintenanceFacade, ActivitiesFacade],
  templateUrl: './general-page.html',
  styleUrl: './general-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneralMaintenancePage {
  protected readonly vm = inject(GeneralMaintenanceFacade);
  protected readonly capture = inject(ActivitiesFacade);
  protected readonly activities = activities;
  protected readonly maxLength = maxObservationLength;
  protected setStatus(id: ActivityId, value: string) {
    if (value === 'pendiente' || value === 'realizada' || value === 'noAplica')
      this.capture.change(id, { estado: value });
  }
  protected readonly formatDate = formatVisitDate;
}
