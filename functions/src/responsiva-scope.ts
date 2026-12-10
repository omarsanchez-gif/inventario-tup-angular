import { createHash } from 'node:crypto';
import type {
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  Transaction,
} from 'firebase-admin/firestore';
import type { ObserveDocuments } from './inventory-page-cache.js';
import { documentStates, type DocumentState } from './responsiva-confirmation.js';
import { validDocumentId } from './inventory-scope.js';

export type DeliveryScope = 'all' | readonly string[];
export function covers(scope: DeliveryScope, id: unknown): id is string {
  return validDocumentId(id) && (scope === 'all' || scope.includes(id));
}

export function validEmissionId(id: unknown): id is string {
  return typeof id === 'string' && /^(inicial|sustitucion-[1-9]\d{0,15})$/u.test(id);
}
export function emissionSlot(record: DocumentSnapshot): string {
  const slot = record.get('emisionActualId') ?? 'inicial';
  if (!validEmissionId(slot)) throw new Error('Referencia de emisión inválida.');
  return slot;
}
export function matchesDelivery(doc: DocumentSnapshot, custody: DocumentSnapshot, assetId: string) {
  return !custody.get('fechaDevolucion') && matchesCustody(doc, custody, assetId);
}

export function matchesCustody(doc: DocumentSnapshot, custody: DocumentSnapshot, assetId: string) {
  const delivered = custody.get('fechaEntrega');
  return (
    !!doc.exists &&
    custody.get('requiereResponsiva') === true &&
    custody.get('responsivaId') === doc.id &&
    doc.id ===
      createHash('sha256')
        .update(JSON.stringify([assetId, custody.id]))
        .digest('hex') &&
    doc.get('activoId') === assetId &&
    doc.get('custodiaId') === custody.id &&
    validDocumentId(doc.get('usuarioId')) &&
    doc.get('usuarioId') === custody.get('usuarioId') &&
    doc.get('areaId') === custody.get('areaEntrega') &&
    ((['pendiente', 'anulada'].includes(doc.get('estado')) &&
      doc.get('emisionVigenteId') === null) ||
      (['por_firmar', 'firmada_entregada'].includes(doc.get('estado')) &&
        validEmissionId(doc.get('emisionVigenteId')) &&
        doc.get('emisionVigenteId') === emissionSlot(doc) &&
        typeof doc.get('folio') === 'string')) &&
    doc.get('requiereResponsiva') === true &&
    typeof delivered?.isEqual === 'function' &&
    delivered.isEqual(doc.get('fechaEntrega'))
  );
}

export async function batchRead(tx: Transaction, refs: DocumentReference[], fields?: string[]) {
  const result: DocumentSnapshot[] = [];
  const unique = [...new Map(refs.map((ref) => [ref.path, ref])).values()];
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    result.push(
      ...(fields ? await tx.getAll(...chunk, { fieldMask: fields }) : await tx.getAll(...chunk)),
    );
  }
  return result;
}

export type Label = 'No requiere' | 'Por revisar' | (typeof documentStates)[DocumentState];
export async function documentLabels(
  db: Firestore,
  tx: Transaction,
  assets: { id: string; custodiaId: unknown }[],
  scope: DeliveryScope | undefined,
  observe?: ObserveDocuments,
) {
  const labels = new Map<string, Label>();
  if (!scope) return labels;
  const records = await batchRead(
    tx,
    assets.flatMap((a) =>
      validDocumentId(a.custodiaId)
        ? [db.collection('activos').doc(a.id).collection('custodias').doc(a.custodiaId)]
        : [],
    ),
    [
      'areaEntrega',
      'requiereResponsiva',
      'fechaDevolucion',
      'responsivaId',
      'fechaEntrega',
      'usuarioId',
    ],
  );
  observe?.(records);
  const required = records.filter((record) => {
    if (
      !record.exists ||
      record.get('fechaDevolucion') ||
      !covers(scope, record.get('areaEntrega'))
    )
      return false;
    const id = record.ref.parent.parent!.id;
    const decision = record.get('requiereResponsiva');
    if (decision === true && validDocumentId(record.get('responsivaId'))) return true;
    if (decision === false || decision === undefined)
      labels.set(id, decision === false ? 'No requiere' : 'Por revisar');
    return false;
  });
  const docs = await batchRead(
    tx,
    required.map((c) => db.collection('responsivas').doc(c.get('responsivaId'))),
  );
  observe?.(docs);
  const byId = new Map(docs.map((d) => [d.id, d]));
  for (const record of required) {
    const id = record.ref.parent.parent!.id;
    const doc = byId.get(record.get('responsivaId'));
    if (doc && matchesDelivery(doc, record, id))
      labels.set(id, documentStates[doc.get('estado') as DocumentState]);
  }
  return labels;
}
