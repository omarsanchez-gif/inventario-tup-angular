import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import type { Template, Series } from '../../../../functions/src/responsiva-template';

interface Version {
  version: number;
  fecha: string;
  autor: string;
}
export interface Settings {
  revision: number;
  version: number;
  autor: string | null;
  fecha: string | null;
  serie: Series | null;
  borrador: Template | null;
  publicada: Template | null;
  usuarios: { id: string; nombre: string; correo: string }[];
  pagina: number;
  historial: Version[];
}
@Injectable({ providedIn: 'root' })
export class SettingsGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  private async call<T>(data: object) {
    return (await httpsCallable<object, T>(this.functions, 'manageResponsivaSettings')(data)).data;
  }
  read(page: number) {
    return this.call<Settings>({ operation: 'read', page });
  }
  version(version: number) {
    return this.call<{ plantilla: Template }>({ operation: 'version', version });
  }
  save(plantilla: Template, revision: number, publish: boolean, confirmarSerie: boolean) {
    return this.call<{ version: number; revision: number }>({
      operation: publish ? 'publish' : 'draft',
      plantilla,
      revision,
      ...(publish ? { confirmarSerie } : {}),
    });
  }
}
