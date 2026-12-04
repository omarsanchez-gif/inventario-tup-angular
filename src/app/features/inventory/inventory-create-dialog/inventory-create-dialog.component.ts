import { ChangeDetectionStrategy, Component, effect, inject, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppDialog } from '../../../shared/ui/dialog/app-dialog';
import { InventoryCreateFacade } from '../inventory-create.facade';
import type { CreatedAsset } from '../inventory.gateway';
@Component({
  selector: 'app-inventory-create-dialog',
  imports: [AppDialog, ReactiveFormsModule],
  providers: [InventoryCreateFacade],
  templateUrl: './inventory-create-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryCreateDialogComponent {
  protected readonly state = inject(InventoryCreateFacade);
  private readonly fb = inject(FormBuilder);
  readonly closed = output<void>();
  readonly created = output<CreatedAsset>();
  protected readonly form = this.fb.nonNullable.group({
    placa: ['', [Validators.required, Validators.pattern(/\S/u), Validators.maxLength(120)]],
    nombre: ['', [Validators.required, Validators.pattern(/\S/u), Validators.maxLength(150)]],
    areaId: ['', Validators.required],
    modeloId: ['', Validators.required],
    estado: ['', Validators.required],
    numeroSerie: ['', Validators.maxLength(150)],
    notas: ['', Validators.maxLength(1000)],
    precioCompra: this.fb.control<number | null>(null, Validators.min(0)),
    fechaCompra: [''],
    fechaVerificacion: [''],
  });
  private readonly solicitudId = crypto.randomUUID();
  constructor() {
    effect(() => {
      if (this.state.catalogs()?.placaAutomatica) this.form.controls.placa.disable();
      else this.form.controls.placa.enable();
    });
    void this.state.load();
  }
  protected async save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { placa, ...draft } = this.form.getRawValue();
    const asset = await this.state.create(
      this.state.catalogs()?.placaAutomatica
        ? { ...draft, solicitudId: this.solicitudId }
        : { ...draft, placa },
    );
    if (asset) this.created.emit(asset);
  }
}
