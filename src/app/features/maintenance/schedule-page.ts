import { interval, showInterval } from '../../../../functions/src/maintenance-hours';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { ActivatedRoute } from '@angular/router';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { deliveryDay } from '../../../../functions/src/responsiva-confirmation';
import { formatVisitDate } from '../../../../functions/src/maintenance-overview';
import { ScheduleFacade } from './schedule.facade';
function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLocaleLowerCase('es');
}
@Component({
  imports: [AppDialog, AppPagination, AppIcon],
  providers: [ScheduleFacade],
  templateUrl: './schedule-page.html',
  styleUrls: ['./general-page.scss', './schedule-page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulePage {
  protected readonly vm = inject(ScheduleFacade);
  private readonly feedback = viewChild<ElementRef<HTMLElement>>('feedback');

  constructor() {
    afterRenderEffect(() => {
      if (this.vm.notice()) this.feedback()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }

  protected readonly search = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('placa') ?? '',
  );
  protected readonly area = signal('');
  protected readonly status = signal('');
  protected readonly requestedPage = signal(1);
  protected readonly areas = computed(() =>
    [...new Map(this.vm.items().map((row) => [row.areaId, row.area])).entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'es'),
    ),
  );
  protected readonly filtered = computed(() => {
    const term = normalize(this.search());
    return this.vm
      .items()
      .filter(
        (row) =>
          (!this.area() || row.areaId === this.area()) &&
          (!this.status() || (this.status() === 'con') === !!row.visita) &&
          normalize(
            [
              row.placa,
              row.nombre,
              row.area,
              row.custodio ?? 'Sin custodio registrado',
              showInterval(row.visita?.franja),
              row.visita?.franja ?? '',
              row.visita ? formatVisitDate(row.visita.fecha) : 'Sin visita programada',
            ].join(' '),
          ).includes(term),
      );
  });
  protected readonly page = computed(() =>
    Math.min(this.requestedPage(), Math.max(1, Math.ceil(this.filtered().length / 10))),
  );
  protected readonly visible = computed(() =>
    this.filtered().slice((this.page() - 1) * 10, this.page() * 10),
  );
  protected readonly visibleIds = computed(() => this.visible().map((row) => row.id));
  protected readonly marked = computed(
    () => this.visibleIds().filter((id) => this.vm.selected().has(id)).length,
  );
  protected readonly date = this.vm.date;
  protected readonly interval = interval;
  protected readonly showInterval = showInterval;
  protected readonly today = () => deliveryDay(new Date());
  protected readonly formatDate = formatVisitDate;
  protected open(mode: 'programar' | 'reprogramar') {
    this.vm.open(mode);
  }
  protected clearSelection() {
    this.vm.select([...this.vm.selected()], false);
  }
}
