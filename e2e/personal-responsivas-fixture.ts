import { createHash, randomUUID } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import type { App } from 'firebase-admin/app';
import PDFDocument from 'pdfkit';
export async function seedPersonal(db: Firestore, app: App, person: string, other: string) {
  if (
    db.projectId !== 'demo-inventario-tup' ||
    !process.env.FIRESTORE_EMULATOR_HOST ||
    !process.env.FIREBASE_STORAGE_EMULATOR_HOST
  )
    throw Error('Se requieren emuladores.');
  const asset = 'personal-' + randomUUID(),
    batch = db.batch(),
    paths: string[] = [],
    objects: string[] = [];
  const bucket = getStorage(app).bucket('demo-inventario-tup.appspot.com');
  function put(path: string, data: object) {
    paths.push(path);
    batch.create(db.doc(path), data);
  }
  async function make(
    tag: string,
    titular: string,
    returned: boolean,
    state: 'por_firmar' | 'firmada_entregada' | 'pendiente',
  ) {
    const assetId = tag === 'H' || tag === 'AJENA' ? asset : asset + '-' + tag;
    const custody = randomUUID(),
      id = createHash('sha256')
        .update(JSON.stringify([assetId, custody]))
        .digest('hex');
    const date = Timestamp.fromMillis(Date.now() - 86400000),
      folio = 'QA-PER-' + tag;
    const common = { usuarioId: titular, fechaEntrega: date, requiereResponsiva: true };
    put('activos/' + assetId + '/custodias/' + custody, {
      ...common,
      areaEntrega: 'qa-area',
      responsivaId: id,
      nombre: 'Persona homónima QA',
      ...(returned ? { fechaDevolucion: Timestamp.now() } : {}),
    });
    if (!returned)
      put('activos/' + assetId, {
        asignado: true,
        custodiaId: custody,
        areaId: 'qa-otra-area',
        nombre: 'Nombre posterior',
      });
    const ref = 'responsivas/' + id;
    put(ref, {
      ...common,
      activoId: assetId,
      custodiaId: custody,
      areaId: 'qa-area',
      estado: state,
      version: 3,
      folio: state === 'pendiente' ? null : folio,
      emisionVigenteId: state === 'pendiente' ? null : 'inicial',
    });
    if (state === 'pendiente') return { id, folio, bytes: Buffer.alloc(0) };
    const pdf = new PDFDocument(),
      parts: Buffer[] = [];
    const bytes = await new Promise<Buffer>((resolve, reject) => {
      pdf.on('data', (c) => parts.push(c));
      pdf.on('end', () => resolve(Buffer.concat(parts)));
      pdf.on('error', reject);
      pdf.text('Documento sintetico ' + folio).end();
    });
    const file = bucket.file(ref + '/inicial/original.pdf');
    objects.push(file.name);
    await file.save(bytes, { resumable: false });
    const [meta] = await file.getMetadata();
    put(ref + '/emisiones/inicial', {
      fase: 'emitida',
      folio,
      generation: String(meta.generation),
      sha256: createHash('sha256').update(bytes).digest('hex'),
      datos: {
        entrega: { activo: 'Equipo al emitir ' + tag, placa: 'QA-' + tag },
        ...(tag === 'V'
          ? { formulario: { estadoFisico: 'Seminuevo', observaciones: 'Dato privado QA' } }
          : {}),
      },
    });
    return { id, folio, bytes };
  }
  const closed = await make('H', person, true, 'firmada_entregada'),
    foreign = await make('AJENA', other, false, 'por_firmar');
  const active = await make('V', person, false, 'por_firmar'),
    pending = await make('P', person, false, 'pendiente');
  await batch.commit();
  return {
    active,
    closed,
    foreign,
    pending,
    async cleanup() {
      const b = db.batch();
      for (const p of paths) b.delete(db.doc(p));
      await b.commit();
      await Promise.all(objects.map((p) => bucket.file(p).delete({ ignoreNotFound: true })));
    },
  };
}
