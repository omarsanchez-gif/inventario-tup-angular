import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';

import { cycleFocus } from '../cycle-focus';
import { AppIcon } from '../icon/app-icon';

let dialogSequence = 0;

@Component({
  selector: 'app-dialog',
  imports: [AppIcon],
  templateUrl: './app-dialog.html',
  host: {
    '(click)': 'dismissFromBackdrop($event)',
    '(keydown)': 'onDialogKey($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppDialog implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocusTo: HTMLElement | null = null;
  private dismissalRequested = false;

  readonly title = input.required<string>();
  readonly wide = input(false);
  readonly dismissible = input(true);
  readonly dismissed = output<void>();
  protected readonly titleId = `app-dialog-title-${++dialogSequence}`;

  protected onDialogKey(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') this.requestDismissal(event);
    else cycleFocus(event, this.dialog().nativeElement);
  }

  ngAfterViewInit(): void {
    this.returnFocusTo =
      this.document.activeElement instanceof HTMLElement ? this.document.activeElement : null;
    this.dialog().nativeElement.showModal();
  }

  ngOnDestroy(): void {
    const element = this.dialog().nativeElement;
    if (element.open) element.close();
    const trigger = this.returnFocusTo;
    if (trigger?.isConnected && trigger !== this.document.body && !trigger.matches(':disabled'))
      trigger.focus();
    // A mutation or a revocation may have removed the original row.
    if (this.document.activeElement === this.document.body) {
      this.document
        .querySelector<HTMLElement>('dialog[open] button:enabled, main[tabindex="-1"]:not([inert])')
        ?.focus({ preventScroll: true });
    }
  }

  protected requestDismissal(event?: Event): void {
    event?.preventDefault();
    if (!this.dismissible() || this.dismissalRequested) return;
    this.dismissalRequested = true;
    this.dismissed.emit();
  }

  protected dismissFromBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.requestDismissal();
  }
}
