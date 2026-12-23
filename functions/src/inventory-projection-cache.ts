import { deflateRawSync, inflateRawSync } from 'node:zlib';

const maxExpanded = 8 * 1024 * 1024;
const ttl = 30_000;

// Only immutable, JSON-safe intermediate projections. Never store authorization decisions.
export class ProjectionCache {
  private readonly entries = new Map<string, { expires: number; bytes: Buffer }>();
  private readonly pending = new Map<string, Promise<unknown>>();
  private size = 0;

  constructor(private readonly capacity = 2 * 1024 * 1024) {}

  private forget(key: string) {
    const old = this.entries.get(key);
    if (old) this.size -= old.bytes.length;
    this.entries.delete(key);
  }

  async read<T>(key: string | null, fetch: () => Promise<T>): Promise<T> {
    if (!key) return fetch();
    const hit = this.entries.get(key);
    if (hit) {
      this.forget(key);
      if (hit.expires > Date.now()) {
        this.entries.set(key, hit);
        this.size += hit.bytes.length;
        return JSON.parse(
          inflateRawSync(hit.bytes, { maxOutputLength: maxExpanded }).toString('utf8'),
        ) as T;
      }
    }
    const other = this.pending.get(key);
    if (other) return other as Promise<T>;
    if (this.pending.size >= 32) return fetch();
    const request = this.load(key, fetch);
    this.pending.set(key, request);
    try {
      return await request;
    } finally {
      this.pending.delete(key);
    }
  }

  private async load<T>(key: string, fetch: () => Promise<T>) {
    const value = await fetch();
    const serialized = JSON.stringify(value);
    if (Buffer.byteLength(serialized) > maxExpanded) return value;
    const bytes = deflateRawSync(serialized, { level: 1 });
    if (bytes.length > this.capacity) return value;
    while (this.size + bytes.length > this.capacity || this.entries.size >= 128)
      this.forget(this.entries.keys().next().value!);
    this.entries.set(key, { bytes, expires: Date.now() + ttl });
    this.size += bytes.length;
    return value;
  }
}

export const inventoryProjections = new ProjectionCache();
