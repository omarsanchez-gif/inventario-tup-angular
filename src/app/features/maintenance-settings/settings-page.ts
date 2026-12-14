import { ChangeDetectionStrategy, Component, inject, signal, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AppDialog } from '../../shared/ui/dialog/app-dialog';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { SettingsFacade } from './settings.facade';
import {
  templateFields,
  logos,
  maxActivities,
  maxLabelLength,
  type MaintenanceTemplate,
} from '../../../../functions/src/maintenance-template';

@Component({
  selector: 'app-maintenance-sample',
  templateUrl: 'sample.html',
  styleUrl: 'sample.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceSample {
  readonly template = input.required<MaintenanceTemplate>();
}

@Component({
  imports: [AppDialog, AppIcon, DatePipe, MaintenanceSample],
  providers: [SettingsFacade],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceSettingsPage {
  protected readonly view = inject(SettingsFacade);
  protected readonly tabs = ['Identidad', 'Actividades', 'Textos y firmas'];
  protected readonly panel = signal(0);
  protected readonly fields = templateFields;
  protected readonly logos = logos;
  protected readonly maxActivities = maxActivities;
  protected readonly maxLabelLength = maxLabelLength;
  protected edit(version?: number) {
    this.panel.set(0);
    if (version === undefined) this.view.open();
    else void this.view.restore(version);
  }
  protected change(index: number, label: string) {
    const rows = this.view.editing()?.actividades;
    if (rows)
      this.view.update({
        actividades: rows.map((item, i) => (i === index ? { ...item, label } : item)),
      });
  }
  protected move(index: number, offset: number) {
    const rows = this.view.editing()?.actividades.slice();
    const dest = index + offset;
    if (!rows || !rows[index] || !rows[dest]) return;
    const [moved] = rows.splice(index, 1);
    rows.splice(dest, 0, moved);
    this.view.update({ actividades: rows });
  }
  protected remove(index: number) {
    const rows = this.view.editing()?.actividades;
    if (rows && rows.length > 1)
      this.view.update({ actividades: rows.filter((_, i) => i !== index) });
  }
  protected add() {
    const rows = this.view.editing()?.actividades;
    if (rows && rows.length < maxActivities)
      this.view.update({ actividades: [...rows, { id: crypto.randomUUID(), label: '' }] });
  }
}
