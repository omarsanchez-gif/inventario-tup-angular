import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { weekdays } from '../../../../functions/src/maintenance-hours';
import { HoursFacade } from './hours.facade';

@Component({
  imports: [AppDialog, AppIcon],
  providers: [HoursFacade],
  templateUrl: './hours-page.html',
  styleUrl: './hours-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HoursPage {
  protected readonly vm = inject(HoursFacade);
  protected readonly names = weekdays;
  protected readonly days = computed(() =>
    weekdays.map((name, i) => ({
      name,
      day: i + 1,
      rows: this.vm.state()?.franjas.filter((row) => row.dia === i + 1) ?? [],
    })),
  );
}
