import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { computed } from '@angular/core';
import { conditions } from '../../../../functions/src/responsiva-document';
import { currencies } from '../../../../functions/src/responsiva-template';
import { DatePipe } from '@angular/common';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { ResponsivasFacade } from './responsivas.facade';

@Component({
  imports: [DatePipe, AppPagination, AppDialog],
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
  protected readonly currencies = currencies;
  protected cents(value: number) {
    return Math.round(value * 100);
  }
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly pdfSource = computed(() => {
    const url = this.view.previewUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
}
