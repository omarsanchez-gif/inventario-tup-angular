import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthFacade } from '../../core/auth/auth.facade';
import { InventoryCreateFacade } from './inventory-create.facade';
import { InventoryEditFacade } from './inventory-edit.facade';
import { InventoryGateway } from './inventory.gateway';

describe('MOD-069 · selección global de modelos', () => {
  for (const edit of [false, true]) {
    it(`conserva la selección y descarta consultas anteriores en ${edit ? 'edición' : 'alta'}`, async () => {
      const user = signal({ uid: 'u', rol: 'usuario', areaIds: ['a'] });
      const request = vi.fn();
      TestBed.configureTestingModule({
        providers: [
          InventoryCreateFacade,
          InventoryEditFacade,
          { provide: AuthFacade, useValue: { user, can: () => true } },
          {
            provide: InventoryGateway,
            useValue: { createCatalogs: request, prepareEdit: request },
          },
        ],
      });
      const create = TestBed.inject(InventoryCreateFacade);
      const update = TestBed.inject(InventoryEditFacade);
      const state = edit ? update : create;
      const options = () => (edit ? update.options() : create.catalogs());
      const id = edit ? 'bien' : undefined;
      const selected = { id: 'original' };
      const match = { id: 'resultado' };
      request.mockResolvedValueOnce({ version: 1, modelos: [selected] });
      if (edit) await update.load('bien');
      else await create.load();
      let finish!: (response: unknown) => void;
      const slow = new Promise<unknown>((resolve) => {
        finish = resolve;
      });
      request
        .mockReturnValueOnce(slow)
        .mockResolvedValueOnce({ version: 1, modelos: [match], modelMatches: 1, next: null });
      const previous = state.findModels(id, 'm', null, selected.id);
      await state.findModels(id, 'mouse', null, selected.id);
      finish({ version: 1, modelos: [], modelMatches: 0 });
      await previous;
      expect(options()).toMatchObject({ modelos: [selected, match], modelMatches: 1, next: null });
      request.mockResolvedValueOnce({ version: 1, modelos: [], modelMatches: 0, next: null });
      await state.findModels(id, 'sin coincidencias', null, selected.id);
      expect(options()).toMatchObject({ modelos: [selected], modelMatches: 0 });
      request.mockResolvedValueOnce({ version: 1, modelos: [match], modelMatches: 1, next: null });
      const revoked = state.findModels(id, 'mouse', null, selected.id);
      user.set({ ...user(), areaIds: [] });
      await revoked;
      expect(options()).toMatchObject({ modelos: [selected], modelMatches: 0 });
    });
  }
});
