import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { maxObservationLength } from '../../../../functions/src/maintenance-activities';
import type { ClosureDetails } from '../../../../functions/src/maintenance-closure';
import { formatVisitDate } from '../../../../functions/src/maintenance-overview';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { ClosureFacade } from './closure.facade';

@Component({
  selector: 'app-maintenance-detail',
  imports: [AppIcon],
  templateUrl: './maintenance-detail.html',
  styleUrl: './maintenance-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceDetail {
  readonly detail = input.required<ClosureDetails>();
  readonly custodian = input.required<string | null>();
  protected readonly closure = inject(ClosureFacade);
  protected readonly formatDate = formatVisitDate;
  protected readonly maxLength = maxObservationLength;
  protected readonly expanded = signal(false);
  private readonly solution = viewChild<ElementRef<HTMLTextAreaElement>>('solution');
  protected readonly findings = computed(() => {
    const items = this.detail().hallazgos;
    const pending = items.filter((item) => item.solucion === null).length;
    const resolved = items.length - pending;
    return [
      pending && (pending === 1 ? '1 pendiente' : pending + ' pendientes'),
      resolved && (resolved === 1 ? '1 resuelto' : resolved + ' resueltos'),
    ]
      .filter(Boolean)
      .join(' · ');
  });
  protected readonly activitySummary = computed(() => {
    const items = this.detail().actividades;
    const done = items.filter((item) => item.estado === 'realizada').length;
    const skipped = items.filter((item) => item.estado === 'noAplica').length;
    const label = done === 1 ? '1 realizada' : done + ' realizadas';
    return skipped
      ? label + ' · ' + skipped + (skipped === 1 ? ' no aplica' : ' no aplican')
      : label;
  });

  constructor() {
    afterRenderEffect(() => this.solution()?.nativeElement.focus());
  }
}
