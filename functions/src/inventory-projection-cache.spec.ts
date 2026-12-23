import { describe, it, expect, vi, afterEach } from 'vitest';
import { ProjectionCache } from './inventory-projection-cache.js';

describe('ACT-022 proyecciones verificadas', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it('conserva más de ocho mil filas compactas sin renovar el vencimiento', async () => {
    vi.useFakeTimers();
    const cache = new ProjectionCache();
    const data = Array.from({ length: 9001 }, (_, id) => [id, 'Área de cómputo']);
    const fetch = vi.fn(async () => data);
    await cache.read('scope', fetch);
    vi.advanceTimersByTime(29999);
    expect(await cache.read('scope', fetch)).toEqual(data);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    await cache.read('scope', fetch);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('comparte solo la carga coincidente y deja reintentar tras un fallo', async () => {
    const cache = new ProjectionCache();
    const fail = vi.fn(async () => {
      throw new Error('desconectado');
    });
    const results = await Promise.allSettled([cache.read('same', fail), cache.read('same', fail)]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(fail).toHaveBeenCalledTimes(1);
    const fetch = vi.fn(async () => [7]);
    await Promise.all(['same', 'same', 'other'].map((key) => cache.read(key, fetch)));
    expect(fetch).toHaveBeenCalledTimes(2);
    await cache.read(null, fetch);
    await cache.read(null, fetch);
    expect(fetch).toHaveBeenCalledTimes(4);
  });
  it('limita bytes y entradas, sin modificar el resultado al desalojar', async () => {
    const fetch = vi.fn(async () => ['1234567890']);
    const small = new ProjectionCache(20);
    for (const key of ['a', 'a', 'b', 'a'])
      expect(await small.read(key, fetch)).toEqual(['1234567890']);
    expect(fetch).toHaveBeenCalledTimes(3);
    const tiny = new ProjectionCache(1);
    await tiny.read('b', fetch);
    await tiny.read('b', fetch);
    expect(fetch).toHaveBeenCalledTimes(5);
    const many = new ProjectionCache();
    for (let i = 0; i < 129; i++) await many.read(String(i), fetch);
    await many.read('0', fetch);
    expect(fetch).toHaveBeenCalledTimes(135);
  });
});
