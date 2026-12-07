import type { DocumentSnapshot, Firestore, Transaction } from 'firebase-admin/firestore';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inventoryPageKey, InventoryPageCache } from './inventory-page-cache.js';

function snapshot(path: string, nanos = 1) {
  return {
    ref: { path },
    updateTime: nanos ? { seconds: 100, nanoseconds: nanos } : undefined,
  } as DocumentSnapshot;
}
const db = { doc: (path: string) => path } as unknown as Firestore;
const tx = (...docs: DocumentSnapshot[]) =>
  ({ getAll: vi.fn().mockResolvedValue(docs) }) as unknown as Transaction;

describe('ACT-022 caché de consultas autorizadas', () => {
  afterEach(() => vi.useRealTimers());
  it('separa el perfil, alcance y parámetros sin exponer el texto', () => {
    const a = snapshot('areas/a'),
      b = snapshot('areas/b'),
      p = snapshot('usuarios/u');
    const key = inventoryPageKey(p, [a, b], ['equipo privado', 10]);
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(inventoryPageKey(p, [b, a], ['equipo privado', 10])).toBe(key);
    expect(inventoryPageKey(p, [a, b], ['equipo privado', 25])).not.toBe(key);
    expect(inventoryPageKey(p, [a], ['equipo privado', 10])).not.toBe(key);
    expect(inventoryPageKey(p, [a, snapshot('areas/b', 2)], ['equipo privado', 10])).not.toBe(key);
    expect(inventoryPageKey(snapshot('usuarios/u', 2), [a, b], ['equipo privado', 10])).not.toBe(
      key,
    );
    expect(inventoryPageKey(snapshot('usuarios/v'), [a, b], ['equipo privado', 10])).not.toBe(key);
    expect(inventoryPageKey(p, [], [])).toBeNull();
  });
  it('revalida en lote, detecta altas y cambios y nunca sirve datos ante un fallo', async () => {
    const cache = new InventoryPageCache<string>();
    const entry = cache.collect('k');
    const item = snapshot('activos/a'),
      absent = snapshot('campus/c', 0);
    entry.observe([item, item, absent]);
    expect(entry.save('página')).toBe(true);
    const read = tx(item, absent);
    expect(await cache.read('k', db, read)).toBe('página');
    expect(read.getAll).toHaveBeenCalledTimes(1);
    expect(await cache.read('k', db, tx(item, snapshot('campus/c')))).toBeUndefined();
    expect(await cache.read('k', db, tx(snapshot('activos/a', 2), absent))).toBeUndefined();
    expect(await cache.read('k', db, tx(snapshot('activos/a', 0), absent))).toBeUndefined();
    const failure = tx();
    vi.mocked(failure.getAll).mockRejectedValueOnce(new Error('sin conexión'));
    await expect(cache.read('k', db, failure)).rejects.toThrow('sin conexión');
  });
  it('no amplía la caducidad al consultar y limita páginas, memoria y lecturas', async () => {
    vi.useFakeTimers();
    const cache = new InventoryPageCache<string>();
    expect(cache.collect(null).save('sin cobertura')).toBe(false);
    expect(cache.collect('grande').save('a'.repeat(131073))).toBe(false);
    const many = cache.collect('muchas');
    many.observe(Array.from({ length: 101 }, (_, i) => snapshot('activos/' + i)));
    expect(many.save('datos')).toBe(false);
    for (let n = 0; n < 65; n++) cache.collect(String(n)).save('lista');
    expect(await cache.read('0', db, tx())).toBeUndefined();
    vi.advanceTimersByTime(29999);
    expect(await cache.read('1', db, tx())).toBe('lista');
    vi.advanceTimersByTime(1);
    expect(await cache.read('1', db, tx())).toBeUndefined();
  });
});
