import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ResponsivasGateway } from '../responsivas/responsivas.gateway';
import { PersonalFacade } from './personal.facade';
import type { PersonalPage } from '../../../../functions/src/responsiva-document';
describe('RESP-005 privacidad de la sesión personal', () => {
  it('descarta una respuesta del titular anterior y una descarga revocada', async () => {
    const user = signal({ uid: 'a' }),
      first: PersonalPage = {
        items: [
          {
            id: 'a',
            folio: 'QA',
            placa: 'a',
            activo: 'A',
            fechaEntrega: '2026-01-01',
            estado: 'por_firmar',
          },
        ],
        total: 1,
        page: 1,
      };
    let resolveFirst!: (value: PersonalPage) => void, resolveDownload!: (value: object) => void;
    const mine = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockResolvedValue({ ...first, items: [], total: 0 });
    const downloadMine = vi
      .fn()
      .mockImplementation(() => new Promise((r) => (resolveDownload = r)));
    TestBed.configureTestingModule({
      providers: [
        PersonalFacade,
        { provide: AuthFacade, useValue: { user, can: () => true } },
        { provide: ResponsivasGateway, useValue: { mine, downloadMine } },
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
    mine.mockResolvedValue(first);
    await facade.list();
    const pending = facade.download(first.items[0]!);
    session.invalidate();
    resolveDownload({ pdf: 'invalid', nombre: 'otro.pdf' });
    await pending;
    expect(facade.result()).toBeNull();
    expect(facade.notice()).toBe('');
    expect(facade.error()).toBe('');
  });
});
