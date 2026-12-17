import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ResponsivasGateway } from '../responsivas/responsivas.gateway';
import { PersonalFacade } from './personal.facade';
import type { PersonalPage } from '../../../../functions/src/responsiva-document';
describe('RESP-005 privacidad de la sesión personal', () => {
  it('descarta una respuesta del titular anterior y una consulta revocada', async () => {
    const user = signal({ uid: 'a' }),
      first: PersonalPage = {
        items: [
          {
            id: 'a',
            folio: 'QA',
            placa: 'a',
            activo: 'A',
            estadoFisico: 'Usado',
            fechaEntrega: '2026-01-01',
            estado: 'por_firmar',
          },
        ],
        total: 1,
        page: 1,
      };
    let resolveFirst!: (value: PersonalPage) => void, resolveSecond!: (value: PersonalPage) => void;
    const mine = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockResolvedValue({ ...first, items: [], total: 0 });
    TestBed.configureTestingModule({
      providers: [
        PersonalFacade,
        { provide: AuthFacade, useValue: { user, can: () => true } },
        { provide: ResponsivasGateway, useValue: { mine } },
      ],
    });
    const facade = TestBed.inject(PersonalFacade),
      session = TestBed.inject(SessionScope);
    TestBed.tick();
    user.set({ uid: 'b' });
    TestBed.tick();
    await Promise.resolve();
    resolveFirst(first);
    await Promise.resolve();
    expect(facade.result()?.total).toBe(0);
    mine.mockImplementationOnce(() => new Promise((r) => (resolveSecond = r)));
    const pending = facade.list();
    session.invalidate();
    resolveSecond(first);
    await pending;
    expect(facade.result()).toBeNull();
    expect(facade.error()).toBe('');
  });
});
