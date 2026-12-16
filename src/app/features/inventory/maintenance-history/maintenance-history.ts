import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { formatVisitDate } from '../../../../../functions/src/maintenance-overview';
import { findingSummary } from '../../../../../functions/src/maintenance-closure';
import { showInterval } from '../../../../../functions/src/maintenance-hours';
import { AppIcon } from '../../../shared/ui/icon/app-icon';
import { AppPagination } from '../../../shared/ui/pagination/app-pagination';
import { MaintenanceHistoryFacade } from '../maintenance-history.facade';

@Component({
  selector: 'app-maintenance-history',
  imports: [AppIcon, AppPagination],
  providers: [MaintenanceHistoryFacade],
  templateUrl: './maintenance-history.html',
  styleUrl: './maintenance-history.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceHistory {
  protected readonly history = inject(MaintenanceHistoryFacade);
  protected readonly visitDate = formatVisitDate;
  protected readonly findings = findingSummary;
  protected readonly interval = showInterval;
}
