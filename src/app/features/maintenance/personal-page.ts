import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { invitationRoute } from '../../../../functions/src/maintenance-invitation';
import { showInterval } from '../../../../functions/src/maintenance-hours';
import {
  formatVisitDate,
  personalReplyLabels,
} from '../../../../functions/src/maintenance-overview';
import { PersonalMaintenanceFacade } from './personal.facade';

@Component({
  imports: [AppPagination, RouterLink],
  providers: [PersonalMaintenanceFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'vm.refresh()' },
  styleUrl: './personal-page.scss',
  templateUrl: './personal-page.html',
})
export class PersonalMaintenancePage {
  protected readonly vm = inject(PersonalMaintenanceFacade);
  protected readonly formatDate = formatVisitDate;
  protected readonly interval = showInterval;
  protected readonly responses = personalReplyLabels;
  protected readonly invitationRoute = invitationRoute;
  protected changeMode(value: string) {
    if (value === 'programadas' || value === 'realizadas')
      this.vm.change({ vista: value, search: '' });
  }
}
