import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { formatVisitDate } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceFacade } from './general.facade';
@Component({
  imports: [AppPagination],
  providers: [GeneralMaintenanceFacade],
  templateUrl: './general-page.html',
  styleUrl: './general-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneralMaintenancePage {
  protected readonly vm = inject(GeneralMaintenanceFacade);
  protected readonly formatDate = formatVisitDate;
}
