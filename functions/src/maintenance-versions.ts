import type { DocumentSnapshot, Firestore, Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  initialTemplate,
  templateProblem,
  validDefinitions,
  type MaintenanceTemplate,
} from './maintenance-template.js';

export const configRef = (db: Firestore) => db.doc('mantenimiento_configuracion/plantilla');
export const versionsRef = (db: Firestore) => db.collection('mantenimiento_plantillas');

// Project stored editions onto the current format without changing the immutable source.
export function storedTemplate(
  value: MaintenanceTemplate & { institucion?: string; unidad?: string },
) {
  if (value && Object.hasOwn(value, 'institucion') && Object.hasOwn(value, 'unidad')) {
    const { institucion, unidad, ...template } = value;
    if (typeof institucion !== 'string' || typeof unidad !== 'string') integrity();
    value = template;
  }
  if (templateProblem(value)) integrity();
  return value;
}

function integrity(): never {
  throw new HttpsError(
    'failed-precondition',
    'Revise la versión de la plantilla de mantenimiento.',
  );
}
export function versionNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) integrity();
  return value;
}
async function definitions(tx: Transaction, db: Firestore, version: number) {
  const [doc] = await tx.getAll(versionsRef(db).doc(String(version)), {
    fieldMask: ['plantilla.actividades'],
  });
  const rows: unknown = doc?.get('plantilla.actividades');
  if (!validDefinitions(rows)) integrity();
  return rows;
}
export async function currentTemplateVersion(tx: Transaction, db: Firestore) {
  const [state] = await tx.getAll(configRef(db), { fieldMask: ['version'] });
  const version = state?.exists ? versionNumber(state.get('version')) : 0;
  if (version) await definitions(tx, db, version);
  return version;
}
function visitVersion(visit: DocumentSnapshot) {
  const raw = visit.get('plantillaVersion');
  const version = raw === undefined ? 0 : versionNumber(raw);
  return version;
}
export async function visitTemplate(tx: Transaction, visit: DocumentSnapshot) {
  const version = visitVersion(visit);
  if (!version) return { version, template: initialTemplate() };
  const doc = await tx.get(versionsRef(visit.ref.firestore).doc(String(version)));
  if (!doc.exists || doc.get('version') !== version) integrity();
  return { version, template: storedTemplate(doc.get('plantilla')) };
}
export async function visitDefinitions(tx: Transaction, visit: DocumentSnapshot) {
  const version = visitVersion(visit);
  if (!version) return undefined;
  return {
    plantillaVersion: version,
    definiciones: await definitions(tx, visit.ref.firestore, version),
  };
}
