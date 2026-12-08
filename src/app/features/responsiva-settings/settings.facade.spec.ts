import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
  newTemplate,
  nextFolio,
  templateProblem,
} from '../../../../functions/src/responsiva-template';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { sample } from './sample';
import { SettingsFacade } from './settings.facade';
import { SettingsGateway, type Settings } from './settings.gateway';

describe('Plantilla de responsivas', () => {
  it('RESP-025 interpreta formato y rechaza variables no reconocidas', () => {
    const t = newTemplate();
    t.textos.pie.texto = '- **{{placa}}** _{{area}}_';
    const line = sample(t).blocks.at(-1)?.lines[0];
    expect(line?.bullet).toBe(true);
    expect(line?.parts[0]).toEqual({ bold: true, italic: false, text: 'DEMO-001' });
    expect(line?.parts.at(-1)).toEqual({ italic: true, bold: false, text: 'Sistemas' });
    expect(templateProblem(t, false)).toBe('');
    t.textos.pie.texto = '{{correo}}';
    expect(templateProblem(t, false)).toContain('variables');
  });
  it('RESP-027 evita sugerir un corte y conserva el número completo al crecer', () => {
    const serie = newTemplate().serie;
    expect(nextFolio(serie)).toBe('');
    expect(nextFolio({ ...serie, corte: 0 })).toBe('TUP-SIS-001');
    expect(nextFolio({ ...serie, corte: 999 })).toBe('TUP-SIS-1000');
    expect(nextFolio({ ...serie, corte: -1 })).toBe('');
  });
  it('RESP-028 ignora lecturas tardías al perder acceso administrativo', async () => {
    let resolve!: (value: Settings) => void;
    const pending = new Promise<Settings>((done) => {
      resolve = done;
    });
    TestBed.configureTestingModule({
      providers: [
        SettingsFacade,
        { provide: AuthFacade, useValue: { role: () => 'admin' } },
        { provide: SettingsGateway, useValue: { read: () => pending } },
      ],
    });
    const facade = TestBed.inject(SettingsFacade);
    expect(facade.busy()).toBe(true);
    TestBed.inject(SessionScope).reconcileAdminAccess('admin', 'usuario');
    resolve({ version: 1 } as Settings);
    await pending;
    expect(facade.state()).toBeNull();
    expect(facade.busy()).toBe(false);
  });
});
