import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { computed } from '@angular/core';
import { conditions, formatPrice } from '../../../../functions/src/responsiva-document';
import { documentStates } from '../../../../functions/src/responsiva-confirmation';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { DatePipe } from '@angular/common';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { ResponsivasFacade } from './responsivas.facade';

@Component({
  imports: [DatePipe, AppPagination, AppDialog, AppIcon],
  providers: [ResponsivasFacade],
  selector: 'app-responsivas-page',
  styleUrl: './responsivas-page.scss',
  templateUrl: './responsivas-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'view.refresh()' },
})
export class ResponsivasPage {
  protected readonly view = inject(ResponsivasFacade);
  protected readonly conditions = conditions;
  protected readonly states = documentStates;
  protected readonly price = formatPrice;
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly pdfSource = computed(() => {
    const url = this.view.previewUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
}
