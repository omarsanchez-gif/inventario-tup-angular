import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db } from './authorization-runtime.js';
import { logoPng } from './template-logo.js';
import {
  initialTemplate,
  templateProblem,
  type MaintenanceTemplate,
} from './maintenance-template.js';
import { configRef, storedTemplate, versionsRef, versionNumber } from './maintenance-versions.js';

const config = configRef(db),
  versions = versionsRef(db);
function invalid(message = 'Revise los datos de la plantilla.'): never {
  throw new HttpsError('invalid-argument', message);
}
function denied(): never {
  throw new HttpsError('permission-denied', 'Se requiere una sesión administrativa vigente.');
}
async function admin(tx: Transaction, uid: string) {
  const result = await tx.get(db.collection('usuarios').where('uid', '==', uid).limit(2));
  const user = result.docs[0];
  if (result.size !== 1 || !user || user.get('rol') !== 'admin' || user.get('activo') !== true)
    denied();
  return {
    autorId: user.id,
    autor: user.get('nombre') ?? 'Administración',
    fecha: FieldValue.serverTimestamp(),
  };
}
function numeric(v: unknown) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) invalid();
  return v;
}
async function load(tx: Transaction, version: number): Promise<MaintenanceTemplate> {
  if (version === 0) return initialTemplate();
  const ref = await tx.get(versions.doc(String(version)));
  if (!ref.exists) throw new HttpsError('failed-precondition', 'Versión no disponible.');
  return storedTemplate(ref.get('plantilla'));
}

export const manageMaintenanceSettings = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 10 },
  async (request) => {
    const identity = adminIdentity(request.auth);
    if (!identity) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    if (!identity.authorized || identity.role !== 'admin') denied();
    const data: Record<string, unknown> = request.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) invalid();
    const op = data['operation'];
    const count = Object.keys(data).length;
    if (op === 'read' || op === 'version') {
      if (count !== (op === 'read' ? 1 : 2)) invalid();
      return db.runTransaction(
        async (tx) => {
          await admin(tx, identity.uid);
          if (op === 'version') return { plantilla: await load(tx, numeric(data['version'])) };
          const state = await tx.get(config);
          const version = state.exists ? versionNumber(state.get('version')) : 0;
          const publicada = await load(tx, version);
          const history = await tx.get(
            versions.orderBy('version', 'desc').select('version', 'fecha', 'autor'),
          );
          const draft = state.get('borrador');
          return {
            revision: state.get('revision') ?? 0,
            version,
            borrador: draft == null ? null : storedTemplate(draft),
            publicada,
            historial: history.docs.map((d) => ({
              version: d.get('version'),
              autor: d.get('autor'),
              fecha: d.get('fecha').toDate().toISOString(),
            })),
          };
        },
        { readOnly: true },
      );
    }
    if ((op !== 'draft' && op !== 'publish') || count !== 3) invalid();
    const revision = numeric(data['revision']);
    const plantilla = data['plantilla'] as MaintenanceTemplate;
    const problem = templateProblem(plantilla);
    if (problem) invalid(problem);
    if (plantilla.logoInstitucion || plantilla.logoUnidad) {
      await db.runTransaction((tx) => admin(tx, identity.uid), { readOnly: true });
      plantilla.logoInstitucion = await logoPng(plantilla.logoInstitucion);
      plantilla.logoUnidad = await logoPng(plantilla.logoUnidad);
    }
    return db.runTransaction(async (tx) => {
      const audit = await admin(tx, identity.uid);
      const state = await tx.get(config);
      if ((state.get('revision') ?? 0) !== revision)
        throw new HttpsError('aborted', 'La configuración cambió. Vuelva a cargarla.');
      const publish = op === 'publish';
      const version = (state.exists ? versionNumber(state.get('version')) : 0) + (publish ? 1 : 0);
      if (publish) tx.create(versions.doc(String(version)), { version, plantilla, ...audit });
      tx.set(config, {
        revision: revision + 1,
        version,
        borrador: publish ? null : plantilla,
        ...audit,
      });
      return { version, revision: revision + 1 };
    });
  },
);
