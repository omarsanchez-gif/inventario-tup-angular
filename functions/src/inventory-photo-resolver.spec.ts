import { describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { digest } from './photo-integrity.js';
import { inventoryImageKey } from './inventory-image-key.js';
import { resolvePhotos, type PhotoRow } from './inventory-photo-resolver.js';
const common = { version: 'photo', storageLayout: 'versioned-v2' };
const bytes = Buffer.from(
  'UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoIAAgAAUAmJYgCdLoAA5gA/upl/8OVPp2d38bzea1YgAAA',
  'base64',
);
const row = (id: string, individual = bytes): PhotoRow => ({
  id,
  model: 'm',
  key: 'k',
  common,
  own: {
    ...common,
    owner: 'activo',
    ownerId: id,
    thumbnailGeneration: '2',
    nativeGeneration: '1',
    thumbnailSha256: digest(individual),
    thumbnailSize: individual.length,
    status: 'ready',
  },
});
describe('DEC-MIG-014 CA-16', () => {
  it('ACT-021 reads one common thumbnail for ten owners, never originals', async () => {
    const load = vi.fn(async () => bytes);
    const report = vi.fn();
    const rows = Array.from({ length: 10 }, (_, i) => row(String(i)));
    const out = await resolvePhotos(rows, load, report);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(
      'modelos-activos/m/versiones/photo/thumbnail.webp',
      undefined,
    );
    expect(out.every((x) => x.result.state === 'valid' && !x.individual)).toBe(true);
    expect(report).not.toHaveBeenCalled();
    console.info(
      'CAL-001 batch',
      JSON.stringify({ owners: 10, objects: load.mock.calls.length, bytes: bytes.length }),
    );
  });
  it('ACT-021 keeps separate images after common removal and model change', async () => {
    const other = await sharp({
      create: { width: 10, height: 15, channels: 3, background: 'blue' },
    })
      .webp()
      .toBuffer();
    const load = vi.fn(async (path: string) => (path.includes('/two/') ? other : bytes));
    const out = await resolvePhotos(
      [
        { ...row('one'), common: undefined },
        { ...row('two', other), common: undefined },
      ],
      load,
      vi.fn(),
    );
    expect(out.map((x) => x.result)).toEqual(
      [bytes, other].map((b) => ({ state: 'valid', webp: b.toString('base64') })),
    );
    const asset = { modeloId: 'm', areaId: 'a', imagen: row('one').own };
    const key = (a: object, info: object | undefined) => inventoryImageKey('one', a, info);
    const first = key(asset, common);
    expect(
      new Set([
        first,
        key(asset, undefined),
        key(asset, { ...common, version: 'next' }),
        key({ ...asset, areaId: 'b' }, common),
        key({ ...asset, modeloId: 'new' }, common),
        key({ ...asset, imagen: { ...asset.imagen, thumbnailGeneration: '3' } }, common),
        inventoryImageKey('two', asset, common),
      ]).size,
    ).toBe(7);
  });
  it.each([
    [403, 'denied'],
    [503, 'temporary'],
  ] as const)('stops on %d without fallback or damage report', async (code, state) => {
    const report = vi.fn();
    const load = vi.fn(async () => {
      throw { code };
    });
    const [photo] = await resolvePhotos([row('x')], load, report);
    expect(photo?.result.state).toBe(state);
    expect(load).toHaveBeenCalledTimes(1);
    expect(report).not.toHaveBeenCalled();
  });
  it.each(['missing', 'corrupt', 'broken'])(
    'logs %s even with a valid alternate',
    async (reason) => {
      const report = vi.fn();
      const input = row('one');
      const load = vi.fn(async (path: string) => {
        if (path.startsWith('activos/')) return bytes;
        if (reason === 'missing') throw { code: 404 };
        return bytes.subarray(0, 16);
      });
      const [photo] = await resolvePhotos(
        [{ ...input, common: reason === 'broken' ? { version: '../other' } : common }],
        load,
        report,
      );
      expect(photo).toMatchObject({
        individual: true,
        cacheable: false,
        result: { state: 'valid' },
      });
      expect(report).toHaveBeenCalledWith(expect.objectContaining({ owner: 'modelo', reason }));
    },
  );
  it('distinguishes absent, corrupt and foreign, without fetching arbitrary paths', async () => {
    const report = vi.fn(),
      load = vi.fn(async () => bytes.subarray(0, 12));
    const out = await resolvePhotos(
      [
        { ...row('a'), common: undefined, own: undefined },
        { ...row('b'), common: undefined },
        { ...row('c'), common: undefined, own: row('b').own },
      ],
      load,
      report,
    );
    expect(out.map((r) => r.result.state)).toEqual(['absent', 'corrupt', 'broken']);
    expect(load).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledTimes(2);
  });
});
