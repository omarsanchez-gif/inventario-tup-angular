import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { formatVisitDate } from '../../../../functions/src/maintenance-overview';
import { showInterval } from '../../../../functions/src/maintenance-hours';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { InvitationFacade } from './invitation.facade';

@Component({
  imports: [AppDialog],
  providers: [InvitationFacade],
  host: { '(window:focus)': 'vm.refresh()' },
  styleUrl: './invitation-page.scss',
  templateUrl: './invitation-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitationPage {
  protected readonly vm = inject(InvitationFacade);
  protected readonly format = formatVisitDate;
  protected readonly interval = showInterval;
  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((p) => this.vm.load(p.get('id') ?? ''));
  }
}
