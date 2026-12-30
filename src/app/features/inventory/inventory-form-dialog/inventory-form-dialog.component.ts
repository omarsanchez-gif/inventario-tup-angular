import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppDialog } from '../../../shared/ui/dialog/app-dialog';
import { InventoryCreateFacade } from '../inventory-create.facade';
import { InventoryEditFacade } from '../inventory-edit.facade';
import type { CreatedAsset } from '../inventory.gateway';
@Component({
  selector: 'app-inventory-form-dialog',
  imports: [AppDialog, ReactiveFormsModule],
  providers: [InventoryCreateFacade, InventoryEditFacade],
  templateUrl: './inventory-form-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryFormDialogComponent implements OnInit {
  readonly assetId = input<string>();
  protected readonly createState = inject(InventoryCreateFacade);
  protected readonly editState = inject(InventoryEditFacade);
  protected get state() {
    return this.assetId() ? this.editState : this.createState;
  }
  protected get options() {
    return this.assetId() ? this.editState.options() : this.createState.catalogs();
  }

  private readonly fb = inject(FormBuilder);
  readonly closed = output<void>();
  readonly saved = output<CreatedAsset>();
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
    asignado: this.fb.control<boolean | null>(null),
  });
  private readonly solicitudId = crypto.randomUUID();
  private readonly destroy = inject(DestroyRef);
  private timer?: ReturnType<typeof setTimeout>;
  protected term = '';
  protected readonly waiting = signal(false);
  protected searchModels(term: string, more = false) {
    clearTimeout(this.timer);
    this.state.cancelSearch();
    this.term = term;
    const cursor = more ? (this.options?.next ?? null) : null;
    this.waiting.set(!more && !!term.trim());
    const run = () => {
      this.waiting.set(false);
      void this.state.findModels(this.assetId(), term, cursor, this.form.controls.modeloId.value);
    };
    if (more || !term.trim()) run();
    else this.timer = setTimeout(run, 300);
  }
  ngOnInit() {
    this.destroy.onDestroy(() => clearTimeout(this.timer));
    void this.load();
  }
  protected async load() {
    const id = this.assetId();
    if (id) {
      this.form.controls.placa.disable();
      const options = await this.editState.load(id);
      if (!options) return;
      const d = options.draft;
      this.form.reset({
        placa: options.placa ?? '',
        nombre: d.nombre ?? '',
        areaId: options.areas.some((area) => area.id === d.areaId) ? d.areaId! : '',
        modeloId: options.modelos.some((model) => model.id === d.modeloId) ? d.modeloId! : '',
        estado: d.estado && options.estados.includes(d.estado) ? d.estado : '',
        numeroSerie: d.numeroSerie ?? '',
        notas: d.notas ?? '',
        precioCompra: d.precioCompra,
        fechaCompra: d.fechaCompra ?? '',
        fechaVerificacion: d.fechaVerificacion ?? '',
        asignado: d.asignado,
      });
    } else {
      await this.createState.load();
      if (this.createState.catalogs()?.placaAutomatica) this.form.controls.placa.disable();
    }
  }
  protected async save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { placa, asignado, ...draft } = this.form.getRawValue();
    const id = this.assetId();
    const result = id
      ? await this.editState.save(id, { ...draft, asignado })
      : await this.createState.create(
          this.createState.catalogs()?.placaAutomatica
            ? { ...draft, solicitudId: this.solicitudId }
            : { ...draft, placa },
        );
    if (result) this.saved.emit(result);
  }
}
