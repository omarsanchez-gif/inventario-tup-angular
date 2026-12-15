import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthFacade } from '../auth/auth.facade';
import { capabilityGuard } from './capability.guard';

describe('capabilityGuard', () => {
  it('MAN-036 revalidates only personal maintenance access and denies a revoked grant', async () => {
    const auth = {
      refreshAuthorization: vi.fn().mockResolvedValue(true),
      can: vi.fn().mockReturnValueOnce(true).mockReturnValue(false),
    };
    const router = { createUrlTree: vi.fn((commands) => ({ commands })) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthFacade, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });
    const check = () =>
      TestBed.runInInjectionContext(() =>
        capabilityGuard('misMantenimientos')({} as never, {} as never),
      );
    expect(await check()).toBe(true);
    expect(await check()).toEqual({ commands: ['/dashboard'] });
    expect(auth.refreshAuthorization.mock.calls).toEqual([['standard'], ['standard']]);
    expect(auth.can.mock.calls).toEqual([
      ['misMantenimientos', 'ver'],
      ['misMantenimientos', 'ver'],
    ]);
  });
  it('LAY-024 CAT-029 revalidates before allowing the pilot route', async () => {
    const auth = {
      refreshAuthorization: vi.fn().mockResolvedValue(true),
      can: vi.fn().mockReturnValue(true),
    };
    const router = { createUrlTree: vi.fn((commands) => ({ commands })) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthFacade, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });

    const result = await TestBed.runInInjectionContext(() =>
      capabilityGuard('categorias')({} as never, {} as never),
    );
    expect(result).toBe(true);
    expect(auth.refreshAuthorization).toHaveBeenCalledWith('categories');
    expect(auth.can).toHaveBeenCalledWith('categorias', 'ver');
  });

  it('LAY-025 FAB-025 redirects when canonical revalidation removes access', async () => {
    const auth = {
      refreshAuthorization: vi.fn().mockResolvedValue(true),
      can: vi.fn().mockReturnValue(false),
    };
    const router = { createUrlTree: vi.fn((commands) => ({ commands })) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthFacade, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });

    const result = await TestBed.runInInjectionContext(() =>
      capabilityGuard('fabricantes')({} as never, {} as never),
    );
    expect(result).toEqual({ commands: ['/dashboard'] });
    expect(auth.refreshAuthorization).toHaveBeenCalledWith('manufacturers');
    expect(auth.can).toHaveBeenCalledWith('fabricantes', 'ver');
  });

  it('LAY-030 ARE-060 checks exactly areas.ver for the Areas route', async () => {
    const auth = {
      refreshAuthorization: vi.fn().mockResolvedValue(true),
      can: vi.fn().mockReturnValue(true),
    };
    const router = { createUrlTree: vi.fn((commands) => ({ commands })) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthFacade, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });

    await expect(
      TestBed.runInInjectionContext(() => capabilityGuard('areas')({} as never, {} as never)),
    ).resolves.toBe(true);
    expect(auth.refreshAuthorization).toHaveBeenCalledWith('areas');
    expect(auth.can).toHaveBeenCalledWith('areas', 'ver');
  });
});
