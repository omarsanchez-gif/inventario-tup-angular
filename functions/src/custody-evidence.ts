import { Timestamp, type DocumentSnapshot } from 'firebase-admin/firestore';

export function isOpenCustody(record: DocumentSnapshot) {
  return (
    record.exists &&
    record.get('fechaDevolucion') == null &&
    (record.get('vigencia') === 'vigente' ||
      (record.get('vigencia') == null && record.get('procedencia') !== 'historica'))
  );
}
export function accreditedDelivery(record: DocumentSnapshot) {
  return (
    record.get('fechaEntrega') instanceof Timestamp ||
    (record.get('procedencia') === 'historica' &&
      record.get('acreditada') === true &&
      record.get('fechaIncorporacion') instanceof Timestamp)
  );
}
export function dateEvidence(row: DocumentSnapshot, field: string) {
  const value = row.get(field);
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    row.get('procedencia') === 'historica'
  )
    return value;
  return null;
}
