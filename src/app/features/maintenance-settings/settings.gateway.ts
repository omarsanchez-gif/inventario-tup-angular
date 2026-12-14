import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import type { MaintenanceTemplate as Template } from '../../../../functions/src/maintenance-template';

interface Version {
  version: number;
  fecha: string;
  autor: string;
}
export interface Settings {
  revision: number;
  version: number;
  publicada: Template;
  borrador: Template | null;
  historial: Version[];
}
@Injectable({ providedIn: 'root' })
export class SettingsGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  private async call<T>(data: object) {
    return (await httpsCallable<object, T>(this.functions, 'manageMaintenanceSettings')(data)).data;
  }
  read() {
    return this.call<Settings>({ operation: 'read' });
  }
  version(version: number) {
    return this.call<{ plantilla: Template }>({ operation: 'version', version });
  }
  save(plantilla: Template, revision: number, publish: boolean) {
    return this.call<{ version: number; revision: number }>({
      operation: publish ? 'publish' : 'draft',
      plantilla,
      revision,
    });
  }
}
