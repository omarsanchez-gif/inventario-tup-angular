import { type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

import { ProjectionCache } from './inventory-projection-cache.js';
import { foldModel, type modelWindow, type ModelKey } from './model-page.js';

type Window = ReturnType<typeof modelWindow>;
type Mode = 'catalog' | 'selector';
type Row = { key: ModelKey; text: string };
const caches = new WeakMap<Firestore, ProjectionCache>();

// Some older catalog writers update fechaActualizacion but not the shared model revision.
async function stamp(db: Firestore, tx: Transaction, collection: string) {
  const ref = db.collection(collection);
  const [latest, count] = await Promise.all([
    tx.get(ref.orderBy('fechaActualizacion', 'desc').limit(1).select()),
    tx.get(ref.count()),
  ]);
  const doc = latest.docs[0];
  return doc
    ? [count.data().count, doc.id, doc.updateTime.seconds, doc.updateTime.nanoseconds]
    : null;
}

async function project(db: Firestore, tx: Transaction, mode: Mode) {
  const admin = mode === 'catalog';
  const order = admin ? 'nombreNormalizado' : 'nombre';
  async function labels(collection: string) {
    const snapshot = await tx.get(db.collection(collection).select('activo', 'nombre'));
    return new Map(snapshot.docs.map((d) => [d.id, d]));
  }
  const [categories, makers] = await Promise.all([labels('categorias'), labels('fabricantes')]);
  const query = db
    .collection('modelos_activos')
    .orderBy(order)
    .select(
      'nombre',
      'modeloNo',
      'categoriaId',
      'fabricanteId',
      'activo',
      ...(admin ? ['nombreNormalizado', 'notas'] : []),
    )
    .limit(200);
  const rows: Row[] = [];
  let page = await tx.get(query);
  while (true) {
    for (const d of page.docs) {
      const category = categories.get(d.get('categoriaId'));
      const maker = makers.get(d.get('fabricanteId'));
      if (
        !admin &&
        (d.get('activo') !== true ||
          category?.get('activo') !== true ||
          maker?.get('activo') !== true)
      )
        continue;
      if (typeof category?.get('nombre') !== 'string' || typeof maker?.get('nombre') !== 'string')
        throw new HttpsError('failed-precondition', 'El modelo requiere conciliación.');
      const fields = admin
        ? [
            d.get('nombre'),
            category.get('nombre'),
            maker.get('nombre'),
            d.get('modeloNo'),
            d.get('notas'),
          ]
        : [d.get('nombre'), maker.get('nombre'), d.get('modeloNo')];
      rows.push({ key: [d.get(order), d.id], text: foldModel(fields.join(' ')) });
    }
    if (page.size < 200) return rows;
    page = await tx.get(query.startAfter(page.docs[page.size - 1]!));
  }
}

// Only called after canonical authorization. Cache neither rows returned to a user nor decisions.
export async function searchModelPage(
  db: Firestore,
  tx: Transaction,
  mode: Mode,
  window: Window,
  revision: number,
) {
  let cache = caches.get(db);
  if (!cache) {
    cache = new ProjectionCache();
    caches.set(db, cache);
  }
  const stamps = await Promise.all(['categorias', 'fabricantes'].map((c) => stamp(db, tx, c)));
  const key = stamps.includes(null) ? null : JSON.stringify([mode, revision, stamps]);
  const rows = await cache.read(key, () => project(db, tx, mode));
  const matches = rows.filter((row) => row.text.includes(window.term));
  const after = window.after;
  const offset = after
    ? matches.findIndex(({ key }) => key[0] === after[0] && key[1] === after[1]) + 1
    : 0;
  if (after && (!offset || offset >= matches.length))
    throw new HttpsError('invalid-argument', 'Actualice la búsqueda de modelos.');
  const items = matches.slice(offset, offset + 10);
  return {
    ids: items.map((row) => row.key[1]),
    matchTotal: matches.length,
    catalogTotal: rows.length,
    next: offset + items.length < matches.length ? window.cursor(items.at(-1)!.key) : null,
  };
}
