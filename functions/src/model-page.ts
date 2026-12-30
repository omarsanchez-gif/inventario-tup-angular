import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { validDocumentId } from './inventory-scope.js';

export const modelRevision = 'control_catalogos/modelos';
export type ModelKey = readonly [string, string];
export function foldModel(text: string) {
  return text
    .trim()
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLocaleLowerCase('es-MX');
}
function invalid(): never {
  throw new HttpsError('invalid-argument', 'Actualice la búsqueda de modelos.');
}

export function modelWindow(raw: unknown, scope: unknown) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    Object.keys(raw).some((k) => !['query', 'cursor'].includes(k))
  )
    invalid();
  const { query = '', cursor = null } = raw as Record<string, unknown>;
  if (typeof query !== 'string' || query.length > 150) invalid();
  const term = foldModel(query);
  const binding = (key: ModelKey) =>
    createHash('sha256')
      .update(JSON.stringify([scope, term, key]))
      .digest('hex');
  let after: ModelKey | undefined;
  if (cursor !== null) {
    if (
      !Array.isArray(cursor) ||
      cursor.length !== 3 ||
      typeof cursor[0] !== 'string' ||
      cursor[0].length > 1500 ||
      !validDocumentId(cursor[1]) ||
      cursor[2] !== binding([cursor[0], cursor[1]])
    )
      invalid();
    after = [cursor[0], cursor[1]];
  }
  const size = 10;
  const cursorFor = (key: ModelKey) => [...key, binding(key)] as const;
  return {
    after,
    term,
    cursor: cursorFor,
    limit: size + 1,
    page<T>(rows: readonly T[], key: (row: T) => ModelKey, eligible: (row: T) => boolean) {
      const items: T[] = [];
      let next: readonly [string, string, string] | null = null;
      for (const [i, row] of rows.entries()) {
        if (eligible(row)) items.push(row);
        if (items.length === 10 || i + 1 === size) {
          if (i + 1 < rows.length) next = cursorFor(key(row));
          break;
        }
      }
      return { items, next };
    },
  };
}
