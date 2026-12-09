import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { SettingsFacade } from './settings.facade';
import { sample } from './sample';
import {
  alignments,
  blockKeys,
  currencies,
  dates,
  fonts,
  newTemplate,
  nextFolio,
  optionalFields,
  paperSpacing,
  sections,
  signerKeys,
  variables,
  type BlockKey,
} from '../../../../functions/src/responsiva-template';

@Component({
  imports: [AppDialog, AppPagination, DatePipe],
  providers: [SettingsFacade],
  selector: 'app-settings-page',
  styleUrl: './settings-page.scss',
  templateUrl: './settings-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  protected readonly view = inject(SettingsFacade);
  protected readonly panel = signal(0);
  protected readonly block = signal<BlockKey>('recepcion');
  protected readonly labels = sections;
  protected readonly paperSpacing = paperSpacing;
  protected readonly blocks = blockKeys;
  protected readonly variables = variables;
  protected readonly signerKeys = signerKeys;
  protected readonly next = nextFolio;
  protected readonly dates = dates;
  protected readonly currencies = currencies;
  protected readonly fonts = fonts;
  protected readonly alignments = alignments;
  protected readonly alignNames = ['Izquierda', 'Centro', 'Derecha', 'Justificada'];
  protected readonly tabs = ['Identidad', 'Textos', 'Firmantes', 'Diseño', 'Folios'];
  protected readonly identity = [
    ['institucion', 'Nombre institucional'],
    ['razonSocial', 'Razón social'],
    ['direccion', 'Dirección'],
    ['ciudad', 'Ciudad'],
    ['estado', 'Estado'],
  ] as const;
  protected readonly sizes = [
    ['puntos', 'Tamaño de letra (pt)', 9, 14],
    ['margen', 'Margen (mm)', 10, 30],
    ['espaciado', 'Espaciado (pt)', 0, 20],
    ['anchoLogo', 'Ancho del logotipo (%)', 10, 60],
    ['anchoImagen', 'Ancho de la imagen (%)', 10, 45],
  ] as const;
  protected readonly options = optionalFields;
  protected readonly fields = Object.keys(optionalFields) as (keyof typeof optionalFields)[];
  protected readonly example = computed(() => sample(this.view.editing() ?? newTemplate()));
  protected readonly reading = signal(false);
  protected readonly zoom = signal(false);
  private fileRead = 0;
  protected open() {
    this.panel.set(0);
    this.zoom.set(false);
    this.view.open();
  }
  protected restore(version: number) {
    this.panel.set(0);
    this.zoom.set(false);
    void this.view.restore(version);
  }
  protected close() {
    this.fileRead++;
    this.reading.set(false);
    this.view.close();
  }
  protected change(
    group: 'identidad' | 'diseno' | 'mostrar' | 'serie' | 'otorgante' | 'vistoBueno',
    key: string,
    value: string | number | boolean | null,
  ) {
    const t = this.view.editing();
    if (t) this.view.update({ [group]: { ...t[group], [key]: value } });
  }
  protected setSigner(key: 'otorgante' | 'vistoBueno', id: string) {
    const user = this.view.state()?.usuarios.find((u) => u.id === id);
    const t = this.view.editing();
    if (t) this.view.update({ [key]: { ...t[key], id, nombre: user?.nombre ?? '' } });
  }
  protected editText(key: 'texto' | 'alineacion', value: string) {
    const t = this.view.editing();
    if (!t) return;
    const k = this.block();
    this.view.update({ textos: { ...t.textos, [k]: { ...t.textos[k], [key]: value } } });
  }
  protected insert(field: HTMLTextAreaElement, token: string) {
    const start = field.selectionStart,
      end = field.selectionEnd;
    const selected = field.value.slice(start, end);
    const variable = token.startsWith('{{');
    const value = variable
      ? token
      : token === '- '
        ? '- ' + selected.replaceAll('\n', '\n- ')
        : token + (selected || 'texto') + token;
    field.setRangeText(value, start, end, 'end');
    this.editText('texto', field.value);
    field.focus();
    if (!variable && !selected && token !== '- ')
      field.setSelectionRange(start + token.length, start + token.length + 5);
  }
  protected chooseBlock(value: string) {
    const key = blockKeys.find((k) => k === value);
    if (key) this.block.set(key);
  }
  protected readLogo(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const id = ++this.fileRead;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1048576) {
      this.reading.set(false);
      this.view.error.set('Seleccione un PNG, JPEG o WebP de hasta 1 MiB.');
      return;
    }
    this.reading.set(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      if (id !== this.fileRead || !this.view.editing()) return;
      this.reading.set(false);
      if (typeof reader.result === 'string') this.view.update({ logo: reader.result });
      else this.view.error.set('No se pudo leer la imagen.');
    };
    reader.readAsDataURL(file);
  }
  protected goReview() {
    void this.view.save(true);
  }
  protected cancelReview() {
    this.view.confirm.set(false);
    this.view.review.set(false);
    this.view.error.set('');
  }
}
