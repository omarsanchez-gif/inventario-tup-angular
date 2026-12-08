import { FieldValue, type DocumentData, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db } from './authorization-runtime.js';
import { MAX_SUPPORTED_USERS } from './admin-users.js';
import { validDocumentId } from './inventory-scope.js';
import {
  newTemplate,
  nextFolio,
  seriesChange,
  signerKeys,
  templateProblem,
  type Template,
  type Series,
} from './responsiva-template.js';

const config = db.collection('responsivas_configuracion').doc('plantilla');
const series = db.collection('responsivas_configuracion').doc('serie');
const versions = db.collection('responsivas_plantillas');
function invalid(message = 'Revise los datos de la plantilla.'): never {
  throw new HttpsError('invalid-argument', message);
}
function denied(): never {
  throw new HttpsError('permission-denied', 'Se requiere una sesión administrativa vigente.');
}
function conflict(message: string): never {
  throw new HttpsError('failed-precondition', message);
}
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function exact(input: Record<string, unknown>, fields: string[]) {
  if (Object.keys(input).length !== fields.length || fields.some((k) => !Object.hasOwn(input, k)))
    invalid();
}
function structure(value: unknown, example: unknown): void {
  if (object(example)) {
    if (!object(value)) invalid();
    exact(value, Object.keys(example));
    for (const [key, child] of Object.entries(example)) structure(value[key], child);
  } else if (
    example === null ? value !== null && typeof value !== 'number' : typeof value !== typeof example
  )
    invalid();
}
function number(value: unknown, min = 0): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > 1e9)
    invalid();
  return value;
}
async function checkAdmin(tx: Transaction, uid: string) {
  const profile = await tx.get(db.collection('usuarios').where('uid', '==', uid).limit(2));
  const user = profile.docs[0];
  if (profile.size !== 1 || !user || user.get('activo') !== true || user.get('rol') !== 'admin')
    denied();
  return {
    autorId: user.id,
    autor: user.get('nombre') ?? 'Administración',
    fecha: FieldValue.serverTimestamp(),
  };
}
async function logoPng(logo: string): Promise<string> {
  if (!logo) return '';
  const message = 'Use un logotipo PNG, JPEG o WebP estático de hasta 1 MiB y 12 megapíxeles.';
  if (logo.length > 1400000) invalid(message);
  const match = /^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/u.exec(logo);
  if (!match) invalid(message);
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.length > 1048576 || bytes.toString('base64') !== match[2]) invalid(message);
  const sharp = (await import('sharp')).default;
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 12000000, failOn: 'warning' });
    const info = await image.metadata();
    if (info.format !== match[1] || (info.pages ?? 1) > 1) invalid(message);
    output = await image
      .rotate()
      .resize({ width: 640, height: 320, fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer();
  } catch {
    invalid(message);
  }
  if (output.length > 160 * 1024)
    invalid('El logotipo procesado supera 160 KiB. Reduzca la resolución.');
  return 'data:image/png;base64,' + output.toString('base64');
}
function currentSeries(data: DocumentData | undefined): Series | null {
  if (!data) return null;
  const value = {
    prefijo: data['prefijo'],
    digitos: data['digitos'],
    corte: data['ultimoReservado'],
  };
  if (!nextFolio(value)) conflict('Revise la serie vigente antes de continuar.');
  return value;
}
async function read(tx: Transaction, page: number) {
  const [state, counter, users] = await Promise.all([
    tx.get(config),
    tx.get(series),
    tx.get(
      db
        .collection('usuarios')
        .where('activo', '==', true)
        .select('nombre', 'correo')
        .limit(MAX_SUPPORTED_USERS + 1),
    ),
  ]);
  if (users.size > MAX_SUPPORTED_USERS)
    throw new HttpsError('resource-exhausted', 'Revise el tamaño del directorio.');
  const version: number = state.get('version') ?? 0;
  const selectedPage = Math.min(page, Math.max(1, Math.ceil(version / 10)));
  const history = await tx.get(
    versions
      .orderBy('version', 'desc')
      .startAt(version - (selectedPage - 1) * 10)
      .limit(10)
      .select('fecha', 'autor', 'version'),
  );
  const published = version ? (await tx.get(versions.doc(String(version)))).get('plantilla') : null;
  if (version && !published) conflict('No se encontró la versión activa.');
  return {
    revision: state.get('revision') ?? 0,
    version,
    serie: currentSeries(counter.data()),
    borrador: state.get('borrador') ?? null,
    publicada: published,
    autor: state.get('autor') ?? null,
    fecha: state.get('fecha')?.toDate().toISOString() ?? null,
    usuarios: users.docs
      .filter((u) => typeof u.get('nombre') === 'string' && u.get('nombre').trim())
      .map((u) => ({ id: u.id, nombre: u.get('nombre'), correo: u.get('correo') ?? '' }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    pagina: selectedPage,
    historial: history.docs.map((h) => ({
      version: h.get('version'),
      autor: h.get('autor'),
      fecha: h.get('fecha').toDate().toISOString(),
    })),
  };
}

export const manageResponsivaSettings = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 10 },
  async (request) => {
    const identity = adminIdentity(request.auth);
    if (!identity) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    if (!identity.authorized || identity.role !== 'admin') denied();
    const data: unknown = request.data;
    if (!object(data)) invalid();
    const op = data['operation'];
    if (op === 'read' || op === 'version') {
      exact(data, ['operation', op === 'read' ? 'page' : 'version']);
      return db.runTransaction(
        async (tx) => {
          await checkAdmin(tx, identity.uid);
          if (op === 'read') return read(tx, number(data['page'], 1));
          const doc = await tx.get(versions.doc(String(number(data['version'], 1))));
          if (!doc.exists) throw new HttpsError('not-found', 'La versión ya no está disponible.');
          return { plantilla: doc.get('plantilla') };
        },
        { readOnly: true },
      );
    }
    if (op !== 'draft' && op !== 'publish') invalid();
    const publish = op === 'publish';
    exact(data, ['operation', 'revision', 'plantilla', ...(publish ? ['confirmarSerie'] : [])]);
    const revision = number(data['revision']);
    if (publish && typeof data['confirmarSerie'] !== 'boolean') invalid();
    structure(data['plantilla'], newTemplate());
    const template = data['plantilla'] as Template;
    const problem = templateProblem(template, publish);
    if (problem) invalid(problem);
    if (template.logo) {
      await db.runTransaction((tx) => checkAdmin(tx, identity.uid), { readOnly: true });
      template.logo = await logoPng(template.logo);
    }
    return db.runTransaction(async (tx) => {
      const audit = await checkAdmin(tx, identity.uid);
      const [state, counter] = await tx.getAll(config, series);
      if (!state || !counter) invalid();
      if (revision !== (state.get('revision') ?? 0))
        throw new HttpsError(
          'aborted',
          'Otro administrador guardó cambios. Vuelva a cargar la configuración.',
        );
      const active = currentSeries(counter.data());
      const proposal = template.serie;
      if (active && (proposal.corte === null || proposal.corte < active.corte!))
        conflict('El consecutivo no puede retroceder.');
      const selected = signerKeys.map((k) => template[k]).filter((s) => s.id);
      for (const signer of selected) {
        if (!validDocumentId(signer.id)) invalid();
        const user = await tx.get(db.collection('usuarios').doc(signer.id));
        if (user.get('activo') !== true || user.get('nombre') !== signer.nombre)
          conflict('Revise los firmantes. Un usuario cambió o dejó de estar activo.');
      }
      const version = (state.get('version') ?? 0) + (publish ? 1 : 0);
      if (publish) {
        const change = seriesChange(proposal, active);
        if (change && data['confirmarSerie'] !== true)
          conflict('Confirme la conciliación de la serie.');
        const next = nextFolio(proposal);
        if (!next) invalid();
        if ((await tx.get(db.collection('responsivas_folios').doc(next))).exists)
          conflict('El próximo folio ya está registrado. Revise el corte.');
        if (change) tx.set(series, { ...proposal, ultimoReservado: proposal.corte, ...audit });
        tx.create(versions.doc(String(version)), { version, plantilla: template, ...audit });
      }
      tx.set(config, {
        revision: revision + 1,
        version,
        borrador: publish ? null : template,
        ...audit,
      });
      return { revision: revision + 1, version };
    });
  },
);
