import { FieldValue, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { adminIdentity, firestore as db } from './authorization-runtime.js';
import type { AdminIdentity } from './admin-users.js';
import {
  access,
  conflict,
  counter,
  exact,
  deliveryFields,
  invalid,
  parseForm,
  prepare,
  reviewData,
  sha,
} from './responsiva-emission-data.js';
import { nextFolio, type Template } from './responsiva-template.js';
import { confirmDelivery } from './confirm-responsiva.js';
import { emissionSlot, validEmissionId } from './responsiva-scope.js';
import { annulResponsiva } from './annul-responsiva.js';
import { personalOriginal } from './personal-responsivas.js';
import { renderResponsiva } from './responsiva-pdf-render.js';
import type { DocumentSnapshotData } from './responsiva-document.js';

type Review = Awaited<ReturnType<typeof reviewData>>;
type Draft = {
  folio: string;
  fase: 'reservada' | 'emitida';
  datos: DocumentSnapshotData;
  imagen?: string;
  revisionPrevia: string;
  generation?: string;
  sha256?: string;
};
const read = <T>(fn: (tx: Transaction) => Promise<T>) => db.runTransaction(fn, { readOnly: true });
const docRef = (record: DocumentSnapshot) =>
  record.ref.collection('emisiones').doc(emissionSlot(record));
const privateFile = (id: string, slot: string, generation?: string) =>
  getStorage()
    .bucket()
    .file('responsivas/' + id + '/' + slot + '/original.pdf', generation ? { generation } : {});
async function picture(review: Review) {
  if (!review.image) return '';
  const { path, generation } = review.image;
  let bytes: Buffer;
  try {
    [bytes] = await getStorage()
      .bucket()
      .file(path, generation ? { generation } : {})
      .download({ start: 0, end: 256 * 1024 });
  } catch (error) {
    if (Number((error as { code?: unknown }).code) === 404) return '';
    throw error;
  }
  if (bytes.length > 256 * 1024) return conflict('Revise la imagen del modelo antes de emitir.');
  const sharp = (await import('sharp')).default;
  return (
    await sharp(bytes, { limitInputPixels: 4000000 })
      .flatten({ background: '#ffffff' })
      .resize({ width: 500, height: 350, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 78 })
      .toBuffer()
  ).toString('base64');
}
async function stored(tx: Transaction, record: DocumentSnapshot) {
  return (await tx.get(docRef(record))).data() as Draft | undefined;
}
async function fileContents(
  id: string,
  slot: string,
  emission: Pick<Draft, 'fase' | 'folio' | 'generation' | 'sha256'>,
) {
  if (emission.fase !== 'emitida' || !emission.generation || !emission.sha256)
    return conflict('El original todavía no está disponible.');
  const [bytes] = await privateFile(id, slot, emission.generation).download();
  if (sha(bytes) !== emission.sha256)
    throw new HttpsError('data-loss', 'No se pudo verificar el PDF original.');
  return { pdf: bytes.toString('base64'), nombre: emission.folio + '.pdf' };
}
async function finish(caller: AdminIdentity, id: string, expectedFolio?: string) {
  const { emission, template, slot } = await read(async (tx) => {
    const ctx = await access(tx, caller, id, 'generar'),
      emission = await stored(tx, ctx.record);
    if (!emission || (expectedFolio && emission.folio !== expectedFolio))
      return conflict('No hay una reserva para recuperar.');
    const template = (
      await tx.get(
        db.collection('responsivas_plantillas').doc(String(emission.datos.plantillaVersion)),
      )
    ).get('plantilla') as Template;
    if (!template) return conflict('No se encontró la versión reservada de la plantilla.');
    return { emission, template, slot: emissionSlot(ctx.record) };
  });
  if (emission.fase === 'emitida') return { folio: emission.folio };
  const file = privateFile(id, slot);
  const [exists] = await file.exists();
  if (!exists) {
    const bytes = await renderResponsiva(
      template,
      emission.datos,
      emission.folio,
      emission.imagen ?? '',
    );
    try {
      await file.save(bytes, {
        resumable: false,
        preconditionOpts: { ifGenerationMatch: 0 },
        metadata: {
          contentType: 'application/pdf',
          cacheControl: 'private, no-store',
          metadata: {
            expediente: id,
            folio: emission.folio,
            revision: emission.revisionPrevia,
            sha256: sha(bytes),
          },
        },
      });
    } catch (error) {
      if (Number((error as { code?: unknown }).code) !== 412) throw error;
    }
  }
  const [meta] = await file.getMetadata(),
    generation = String(meta.generation);
  const [bytes] = await privateFile(id, slot, generation).download();
  const hash = sha(bytes);
  if (
    meta.metadata?.['expediente'] !== id ||
    meta.metadata?.['folio'] !== emission.folio ||
    meta.metadata?.['revision'] !== emission.revisionPrevia ||
    meta.metadata?.['sha256'] !== hash
  )
    throw new HttpsError('data-loss', 'El archivo no coincide con la reserva.');
  return db.runTransaction(async (tx) => {
    const ctx = await access(tx, caller, id, 'generar'),
      current = await stored(tx, ctx.record);
    if (!current || current.folio !== emission.folio)
      return conflict('Revise la reserva de la emisión.');
    if (current.fase !== 'emitida') {
      tx.update(docRef(ctx.record), {
        fase: 'emitida',
        generation,
        sha256: hash,
        fechaEmision: FieldValue.serverTimestamp(),
        imagen: FieldValue.delete(),
      });
      tx.update(ctx.record.ref, {
        estado: 'por_firmar',
        emisionVigenteId: slot,
        version: FieldValue.increment(1),
      });
    }
    return { folio: current.folio };
  });
}

export const manageResponsivaPdf = onCall(
  {
    region: 'us-central1',
    invoker: 'public',
    minInstances: 0,
    maxInstances: 10,
    memory: '512MiB',
    timeoutSeconds: 90,
  },
  async (request) => {
    const caller = adminIdentity(request.auth);
    if (!caller) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    if (!caller.authorized) throw new HttpsError('permission-denied', 'Acceso denegado.');
    const input: unknown = request.data;
    if (!input || typeof input !== 'object') return invalid();
    const op = (input as Record<string, unknown>)['operation'];
    if (op === 'annul') return annulResponsiva(caller, input);
    if (op === 'confirmDelivery') return confirmDelivery(caller, input);
    if (
      ![
        'prepare',
        'preview',
        'issue',
        'recover',
        'download',
        'downloadMine',
        'downloadHistory',
      ].includes(String(op))
    )
      return invalid();
    exact(input, [
      'operation',
      'id',
      ...(op === 'downloadHistory' ? ['emisionId'] : []),
      ...(['download', 'downloadMine', 'recover'].includes(String(op)) &&
      Object.hasOwn(input, 'folio')
        ? ['folio']
        : []),
      ...(op === 'preview' || op === 'issue' ? ['formulario'] : []),
      ...(op === 'issue' ? ['revisionPrevia'] : []),
    ]);
    const id = input['id'];
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/u.test(id)) return invalid();
    if (op === 'prepare')
      return read(async (tx) => prepare(tx, await access(tx, caller, id, 'generar')));
    if (op === 'download' || op === 'downloadMine' || op === 'downloadHistory') {
      const lookup = () =>
        read(async (tx) => {
          if (op === 'downloadMine') return personalOriginal(tx, caller, id);
          const ctx = await access(tx, caller, id, 'ver');
          const slot =
            op === 'downloadHistory' ? input['emisionId'] : ctx.record.get('emisionVigenteId');
          if (!validEmissionId(slot)) return conflict('El original todavía no está disponible.');
          const snapshot = await tx.get(ctx.record.ref.collection('emisiones').doc(slot));
          const emission = snapshot.data() as Draft | undefined;
          if (
            emission?.fase !== 'emitida' ||
            (op === 'downloadHistory' ? !snapshot.get('anulacion') : !!snapshot.get('anulacion'))
          )
            return conflict('El original todavía no está disponible.');
          return { ...emission, slot };
        });
      const emission = await lookup();
      if (Object.hasOwn(input, 'folio') && input['folio'] !== emission.folio)
        return conflict('El folio cambió. Actualice la lista.');
      const file = await fileContents(id, emission.slot, emission);
      const latest = await lookup();
      if (
        latest.generation !== emission.generation ||
        latest.sha256 !== emission.sha256 ||
        latest.folio !== emission.folio
      )
        return conflict('El original cambió. Actualice la lista.');
      return file;
    }
    if (op === 'recover') {
      if (Object.hasOwn(input, 'folio') && typeof input['folio'] !== 'string') return invalid();
      return finish(caller, id, input['folio'] as string | undefined);
    }
    const form = parseForm(input['formulario']),
      expected = input['revisionPrevia'];
    if (op === 'issue' && (typeof expected !== 'string' || !/^[a-f0-9]{64}$/u.test(expected)))
      return invalid();
    const lookup = () =>
      read(async (tx) => {
        const ctx = await access(tx, caller, id, 'generar');
        if (ctx.record.get('folio')) {
          const existing = await stored(tx, ctx.record);
          if (
            op === 'issue' &&
            existing &&
            existing.revisionPrevia === expected &&
            JSON.stringify(deliveryFields(existing.datos.formulario)) === JSON.stringify(form)
          )
            return existing.folio;
          return conflict(
            'Ya existe una reserva. Actualice la lista para recuperar o descargar el original.',
          );
        }
        return reviewData(tx, ctx, form);
      });
    const reviewed = await lookup();
    if (typeof reviewed === 'string') return finish(caller, id, reviewed);
    const image = await picture(reviewed),
      revision = sha('layout-2:' + reviewed.fingerprint + ':' + sha(image));
    if (op === 'preview') {
      const bytes = await renderResponsiva(reviewed.template, reviewed.data, 'PROVISIONAL', image);
      const latest = await lookup();
      if (typeof latest === 'string' || latest.fingerprint !== reviewed.fingerprint)
        return conflict('Los datos cambiaron. Vuelva a revisar la vista previa.');
      return {
        pdf: bytes.toString('base64'),
        nombre: 'Vista-previa.pdf',
        datosOficiales: reviewed.details,
        revisionPrevia: revision,
      };
    }
    if (revision !== expected)
      return conflict(
        'Cambió la entrega, la plantilla, la imagen o un firmante. Revise una nueva vista previa.',
      );
    const reserved = await db.runTransaction(async (tx) => {
      const ctx = await access(tx, caller, id, 'generar'),
        ref = docRef(ctx.record),
        existing = await stored(tx, ctx.record);
      if (existing) {
        if (existing.revisionPrevia === expected) return existing.folio;
        return conflict('Otro operador ya reservó esta emisión.');
      }
      const latest = await reviewData(tx, ctx, form);
      if (latest.fingerprint !== reviewed.fingerprint)
        return conflict('Los datos cambiaron. Vuelva a revisar la vista previa.');
      const folio = nextFolio(latest.sequence);
      if (!folio) return conflict('Revise la serie institucional.');
      const reservation = db.collection('responsivas_folios').doc(folio);
      if ((await tx.get(reservation)).exists)
        return conflict('El folio ya está reservado. Revise la serie.');
      tx.create(reservation, {
        expedienteId: id,
        emisionId: ref.id,
        fecha: FieldValue.serverTimestamp(),
      });
      tx.update(counter, { ultimoReservado: latest.sequence.corte + 1 });
      tx.create(ref, {
        ...(ctx.record.get('sustituyeId') ? { sustituyeId: ctx.record.get('sustituyeId') } : {}),
        fase: 'reservada',
        folio,
        datos: latest.data,
        imagen: image,
        revisionPrevia: revision,
        operadorId: ctx.operator,
        operadorNombre: ctx.operatorName,
        fechaReserva: FieldValue.serverTimestamp(),
      });
      tx.update(ctx.record.ref, { folio, version: FieldValue.increment(1) });
      return folio;
    });
    return finish(caller, id, reserved);
  },
);
