import type { DocumentSnapshot, Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { firestore as db } from './authorization-runtime.js';
import type { AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { validDocumentId } from './inventory-scope.js';
import { batchRead, matchesCustody, emissionSlot } from './responsiva-scope.js';

import type { PersonalItem, PersonalPage } from './responsiva-document.js';

const unavailable = () => new HttpsError('not-found', 'El documento no está disponible.');
async function owner(tx: Transaction, caller: AdminIdentity) {
  const profiles = await tx.get(db.collection('usuarios').where('uid', '==', caller.uid).limit(2));
  const profile = profiles.size === 1 ? profiles.docs[0] : undefined;
  if (
    !profile ||
    profile.get('rol') !== caller.role ||
    !canonicalPermissionFromData(profile.data(), 'misResponsivas', 'ver')
  )
    throw new HttpsError('permission-denied', 'Acceso denegado.');
  return profile.id;
}
function eligible(r: DocumentSnapshot, person: string) {
  return (
    r.get('usuarioId') === person &&
    validDocumentId(r.get('activoId')) &&
    validDocumentId(r.get('custodiaId')) &&
    ['por_firmar', 'firmada_entregada'].includes(r.get('estado')) &&
    r.get('emisionVigenteId') === emissionSlot(r) &&
    typeof r.get('folio') === 'string' &&
    !!r.get('folio')
  );
}
const custodyRef = (r: DocumentSnapshot) =>
  db.collection('activos').doc(r.get('activoId')).collection('custodias').doc(r.get('custodiaId'));
const emissionRef = (r: DocumentSnapshot) => r.ref.collection('emisiones').doc(emissionSlot(r));
const custodyFields = [
  'fechaEntrega',
  'fechaDevolucion',
  'responsivaId',
  'usuarioId',
  'areaEntrega',
  'requiereResponsiva',
];
const emissionFields = [
  'anulacion.estadoAnterior',
  'fase',
  'folio',
  'generation',
  'sha256',
  'datos.entrega.placa',
  'datos.entrega.activo',
];
function entry(
  r: DocumentSnapshot,
  c: DocumentSnapshot | undefined,
  e: DocumentSnapshot | undefined,
) {
  if (
    !c?.exists ||
    !e?.exists ||
    !matchesCustody(r, c, r.get('activoId')) ||
    e.get('anulacion') ||
    e.get('fase') !== 'emitida' ||
    e.get('folio') !== r.get('folio') ||
    typeof e.get('generation') !== 'string' ||
    !/^\d+$/u.test(e.get('generation')) ||
    typeof e.get('sha256') !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(e.get('sha256'))
  )
    return;
  const returned = c.get('fechaDevolucion');
  if (returned != null && typeof returned.toDate !== 'function') return;
  const item: PersonalItem = {
    id: r.id,
    folio: e.get('folio'),
    estado: r.get('estado'),
    placa: e.get('datos.entrega.placa') ?? '',
    activo: e.get('datos.entrega.activo') ?? '',
    fechaEntrega: c.get('fechaEntrega').toDate().toISOString(),
  };
  return {
    item,
    view: returned ? 'historico' : 'vigentes',
    generation: e.get('generation') as string,
    sha256: e.get('sha256') as string,
  };
}
export async function personalList(
  caller: AdminIdentity,
  input: Record<string, unknown>,
): Promise<PersonalPage> {
  const { vista, page } = input;
  if (
    Object.keys(input).length !== 3 ||
    (vista !== 'vigentes' && vista !== 'historico') ||
    typeof page !== 'number' ||
    !Number.isSafeInteger(page) ||
    page < 1
  )
    throw new HttpsError('invalid-argument', 'Revise la vista y la página.');
  return db.runTransaction(
    async (tx) => {
      const person = await owner(tx, caller);
      const results = await tx.get(db.collection('responsivas').where('usuarioId', '==', person));
      const records = results.docs.filter((r) => eligible(r, person));
      const [custodies, emissions] = await Promise.all([
        batchRead(tx, records.map(custodyRef), custodyFields),
        batchRead(tx, records.map(emissionRef), emissionFields),
      ]);
      const byPath = new Map([...custodies, ...emissions].map((d) => [d.ref.path, d]));
      const items = records.flatMap((r) => {
        const result = entry(r, byPath.get(custodyRef(r).path), byPath.get(emissionRef(r).path));
        return result && result.view === vista ? [result.item] : [];
      });
      if (vista === 'historico') {
        for (const record of results.docs.filter(
          (r) =>
            r.get('tieneAnulaciones') === true &&
            validDocumentId(r.get('activoId')) &&
            validDocumentId(r.get('custodiaId')),
        )) {
          const custody = byPath.get(custodyRef(record).path) ?? (await tx.get(custodyRef(record)));
          if (!custody.exists || !matchesCustody(record, custody, record.get('activoId'))) continue;
          const all = await tx.get(record.ref.collection('emisiones').select(...emissionFields));
          for (const e of all.docs) {
            if (
              e.get('fase') !== 'emitida' ||
              !e.get('anulacion') ||
              typeof e.get('folio') !== 'string'
            )
              continue;
            items.push({
              id: record.id,
              folio: e.get('folio'),
              placa: e.get('datos.entrega.placa') ?? '',
              activo: e.get('datos.entrega.activo') ?? '',
              fechaEntrega: custody.get('fechaEntrega').toDate().toISOString(),
              estado: 'anulada',
            });
          }
        }
      }
      items.sort(
        (a, b) =>
          b.fechaEntrega.localeCompare(a.fechaEntrega) ||
          a.id.localeCompare(b.id) ||
          a.folio.localeCompare(b.folio),
      );
      const actual = Math.min(page, Math.max(1, Math.ceil(items.length / 10)));
      return {
        items: items.slice((actual - 1) * 10, actual * 10),
        total: items.length,
        page: actual,
      };
    },
    { readOnly: true },
  );
}
export async function personalOriginal(tx: Transaction, caller: AdminIdentity, id: string) {
  const person = await owner(tx, caller);
  const r = await tx.get(db.collection('responsivas').doc(id));
  if (!r.exists || !eligible(r, person)) throw unavailable();
  const [c, e] = await tx.getAll(custodyRef(r), emissionRef(r));
  const result = entry(r, c, e);
  if (!result) throw unavailable();
  return {
    slot: emissionSlot(r),
    fase: 'emitida' as const,
    folio: result.item.folio,
    generation: result.generation,
    sha256: result.sha256,
  };
}
