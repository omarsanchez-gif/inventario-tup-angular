import { showInterval } from '../../../../functions/src/maintenance-hours';
import { DomSanitizer } from '@angular/platform-browser';
import { ChangeDetectionStrategy, Component, inject, computed, signal } from '@angular/core';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { formatVisitDate, replyLabels } from '../../../../functions/src/maintenance-overview';
import { GeneralMaintenanceFacade } from './general.facade';
import { ActivitiesFacade } from './activities.facade';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import {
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
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly pdfSource = computed(() => {
    const file = this.capture.pdf();
    return file ? this.sanitizer.bypassSecurityTrustResourceUrl(file.url) : null;
  });
  protected readonly loaded = signal('');
  protected print(frame: HTMLIFrameElement) {
    const file = this.capture.pdf();
    if (!file || this.loaded() !== file.url) return;
    try {
      const viewer = frame.contentWindow;
      if (!viewer) throw new Error();
      viewer.print();
    } catch {
      this.capture.error.set(
        'Este navegador no permite imprimir desde la vista previa. Descargue el PDF e imprímalo desde su visor.',
      );
    }
  }
  protected readonly maxLength = maxObservationLength;
  protected setStatus(id: ActivityId, value: string) {
    if (value === 'pendiente' || value === 'realizada' || value === 'noAplica')
      this.capture.change(id, { estado: value });
  }
  protected readonly replyLabels = replyLabels;
  protected readonly formatDate = formatVisitDate;
  protected readonly showInterval = showInterval;
}
