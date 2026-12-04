import { ChangeDetectionStrategy, Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppDialog } from '../../../shared/ui/dialog/app-dialog';
import { InventoryStatusFacade } from '../inventory-status.facade';
import type { CreatedAsset, InventoryItem } from '../inventory.gateway';

@Component({
  imports: [AppDialog, ReactiveFormsModule],
  providers: [InventoryStatusFacade],
  selector: 'app-inventory-status-dialog',
  templateUrl: './inventory-status-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryStatusDialogComponent implements OnInit {
  readonly item = input.required<InventoryItem>();
  readonly closed = output<void>();
  readonly saved = output<CreatedAsset>();
  protected readonly state = inject(InventoryStatusFacade);
  protected readonly selected = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });
  ngOnInit() {
    void this.load();
  }
  protected async load() {
    const options = await this.state.load(this.item().id);
    if (options) this.selected.setValue(options.estado ?? '');
  }
  protected async save() {
    const result = await this.state.save(this.item().id, this.selected.value);
    if (result) this.saved.emit(result);
  }
}
