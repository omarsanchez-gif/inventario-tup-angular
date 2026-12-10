import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { deliveryDay } from '../../../../functions/src/responsiva-confirmation';
import { ScheduleFacade } from './schedule.facade';
@Component({
  imports: [AppDialog],
  providers: [ScheduleFacade],
  templateUrl: './schedule-page.html',
  styleUrl: './schedule-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulePage {
  protected readonly vm = inject(ScheduleFacade);
  protected readonly plate = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('placa') ?? '',
  );
  protected readonly date = signal('');
  protected readonly today = () => deliveryDay(new Date());
  constructor() {
    if (this.plate()) void this.vm.lookup(this.plate());
  }
  protected changePlate(value: string) {
    this.plate.set(value);
    this.vm.reset();
  }
  protected open() {
    this.date.set(this.vm.equipment()?.visita?.fecha ?? '');
    this.vm.open();
  }
  protected formatDate(value: string) {
    const [year, month, day] = value.split('-');
    return [day, month, year].join('/');
  }
}
