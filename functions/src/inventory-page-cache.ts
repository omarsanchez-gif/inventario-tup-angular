import { createHash } from 'node:crypto';
import type { DocumentSnapshot, Firestore, Transaction } from 'firebase-admin/firestore';

type Revision = [string, number, number];
export type ObserveDocuments = (docs: DocumentSnapshot[]) => void;

function revision(doc: DocumentSnapshot): Revision {
  const time = doc.updateTime;
  return [doc.ref.path, time?.seconds ?? -1, time?.nanoseconds ?? -1];
}

export function inventoryPageKey(
  profile: DocumentSnapshot,
  areas: DocumentSnapshot[],
  query: readonly unknown[],
) {
  if (!profile.updateTime || !areas.length || areas.some((area) => !area.updateTime)) return null;
  const scope = areas.map(revision).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return createHash('sha256')
    .update(JSON.stringify([revision(profile), scope, query]))
    .digest('hex');
}

// El último acceso cambia al renovar la sesión de miniaturas. Solo el contexto
// autorizado y la consulta determinan si una posición sigue siendo reutilizable.
export function inventoryCursorKey(
  profile: DocumentSnapshot,
  coverage: readonly string[],
  query: readonly unknown[],
) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        profile.ref.path,
        profile.get('versionPermisos') ?? null,
        [...coverage].sort(),
        query,
      ]),
    )
    .digest('hex');
}

export class InventoryPageCache<T> {
  private readonly entries = new Map<string, { expires: number; versions: Revision[]; page: T }>();

  async read(key: string, db: Firestore, tx: Transaction) {
    const entry = this.entries.get(key);
    if (!entry) return;
    if (entry.expires <= Date.now()) {
      this.entries.delete(key);
      return;
    }
    // Even an absent model/campus is a dependency. Creating it must invalidate the page.
    const docs = entry.versions.length
      ? await tx.getAll(...entry.versions.map(([path]) => db.doc(path)), { fieldMask: ['areaId'] })
      : [];
    if (
      docs.length !== entry.versions.length ||
      !docs.every((doc, index) => {
        const [path, seconds, nanos] = revision(doc);
        const expected = entry.versions[index]!;
        return path === expected[0] && seconds === expected[1] && nanos === expected[2];
      }) ||
      entry.expires <= Date.now()
    )
      return;
    return entry.page;
  }

  collect(key: string | null) {
    const dependencies = new Map<string, Revision>();
    const observe: ObserveDocuments = (docs) => {
      if (!key) return;
      for (const doc of docs) {
        if (dependencies.size > 100) break;
        dependencies.set(doc.ref.path, revision(doc));
      }
    };
    const save = (page: T) => {
      if (!key || dependencies.size > 100) return false;
      const versions = [...dependencies.values()];
      if (Buffer.byteLength(JSON.stringify([versions, page])) > 128 * 1024) return false;
      this.entries.delete(key);
      if (this.entries.size >= 64) this.entries.delete(this.entries.keys().next().value!);
      this.entries.set(key, { expires: Date.now() + 30_000, versions, page });
      return true;
    };
    return { observe, save };
  }
}
