import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { initialTemplate, templateProblem } from '../../../../functions/src/maintenance-template';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { SettingsFacade } from './settings.facade';
import { SettingsGateway, type Settings } from './settings.gateway';

describe('Plantilla de mantenimiento', () => {
  it('MAN-013 limita la cantidad y longitud de actividades y conserva las nueve iniciales', () => {
    const t = initialTemplate();
    t.actividades = Array.from({ length: 30 }, (_, i) => ({
      id: 'demo-' + i,
      label: 'Actividad ' + i,
    }));
    expect(templateProblem(t)).toBe('');
    t.actividades.push({ id: 'extra', label: 'Extra' });
    expect(templateProblem(t)).toContain('30');
    t.actividades.pop();
    t.actividades[0].label = 'a'.repeat(241);
    expect(templateProblem(t)).toContain('240');
    expect(initialTemplate().actividades).toHaveLength(9);
  });
  it('MAN-013 ignora lecturas tardías al perder acceso administrativo', async () => {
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
