import { createHash } from 'node:crypto';
import type { DocumentSnapshot, Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { firestore as db } from './authorization-runtime.js';
import { MAX_SUPPORTED_USERS, type AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { covers, matchesDelivery } from './responsiva-scope.js';
import { assetModelImagePaths } from './asset-model-image-storage.js';
import {
  conditions,
  type DocumentForm,
  type DocumentSnapshotData,
  type Preparation,
} from './responsiva-document.js';
import { currencies, nextFolio, type Template } from './responsiva-template.js';

export const config = db.doc('responsivas_configuracion/plantilla'),
  counter = db.doc('responsivas_configuracion/serie');
export const invalid = (message = 'Revise los datos de la emisión.'): never => {
  throw new HttpsError('invalid-argument', message);
};
export const conflict = (message: string): never => {
  throw new HttpsError('failed-precondition', message);
};
const unavailable = (): never => {
  throw new HttpsError('not-found', 'La responsiva no está disponible.');
};
export const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
export function exact(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(value, k))
  )
    invalid();
}
const formKeys = [
  'clase',
  'estadoFisico',
  'valorCentavos',
  'moneda',
  'accesorios',
  'observaciones',
  'otorganteId',
  'vistoBuenoId',
  'cargoOtorgante',
  'cargoVistoBueno',
];
export function parseForm(raw: unknown): DocumentForm {
  exact(raw, formKeys);
  for (const key of formKeys.filter((k) => k !== 'valorCentavos')) {
    const v = raw[key],
      limit =
        key === 'observaciones' || key === 'accesorios' ? 1500 : key.endsWith('Id') ? 1500 : 120;
    if (typeof v !== 'string' || v.length > limit || (!v.trim() && key !== 'observaciones'))
      invalid();
  }
  const f = raw as unknown as DocumentForm;
  if (
    !['Equipo', 'Herramienta'].includes(f.clase) ||
    !conditions.some((v) => v === f.estadoFisico) ||
    !currencies.includes(f.moneda) ||
    !validDocumentId(f.otorganteId) ||
    !validDocumentId(f.vistoBuenoId) ||
    (f.valorCentavos !== null &&
      (!Number.isSafeInteger(f.valorCentavos) ||
        f.valorCentavos < 0 ||
        f.valorCentavos > 999999999999))
  )
    invalid();
  // Explicit field order keeps the reviewed content stable across JSON serializers.
  return {
    clase: f.clase,
    estadoFisico: f.estadoFisico,
    valorCentavos: f.valorCentavos,
    moneda: f.moneda,
    accesorios: f.accesorios.trim(),
    observaciones: f.observaciones.trim(),
    otorganteId: f.otorganteId,
    vistoBuenoId: f.vistoBuenoId,
    cargoOtorgante: f.cargoOtorgante.trim(),
    cargoVistoBueno: f.cargoVistoBueno.trim(),
  };
}
export async function access(
  tx: Transaction,
  caller: AdminIdentity,
  id: string,
  generate: boolean,
) {
  const profiles = await tx.get(db.collection('usuarios').where('uid', '==', caller.uid).limit(2));
  const profile = profiles.size === 1 ? profiles.docs[0] : undefined,
    data = profile?.data();
  if (
    !data ||
    data['rol'] !== caller.role ||
    !canonicalPermissionFromData(data, 'responsivas', 'ver') ||
    (generate && !canonicalPermissionFromData(data, 'responsivas', 'generar'))
  )
    throw new HttpsError('permission-denied', 'Acceso denegado.');
  const record = await tx.get(db.collection('responsivas').doc(id));
  if (
    !record.exists ||
    !covers(
      data['rol'] === 'admin' ? 'all' : assignedAreas(data['areaIds']),
      record.get('areaId'),
    ) ||
    !validDocumentId(record.get('activoId')) ||
    !validDocumentId(record.get('custodiaId'))
  )
    return unavailable();
  const assetRef = db.collection('activos').doc(record.get('activoId'));
  const [asset, custody] = await tx.getAll(
    assetRef,
    assetRef.collection('custodias').doc(record.get('custodiaId')),
  );
  if (
    !asset?.exists ||
    asset.get('custodiaId') !== custody?.id ||
    asset.get('asignado') !== true ||
    !custody?.exists ||
    !matchesDelivery(record, custody, asset.id)
  )
    return unavailable();
  return { record, asset, custody, operator: profile!.id };
}
export type Context = Awaited<ReturnType<typeof access>>;
export async function official(tx: Transaction) {
  const [state, serie] = await tx.getAll(config, counter);
  const version = state?.get('version'),
    sequence = serie?.data();
  if (!Number.isSafeInteger(version) || version < 1)
    return conflict('Publique la plantilla oficial en Configuraciones → Responsivas.');
  const template = (await tx.get(db.collection('responsivas_plantillas').doc(String(version)))).get(
    'plantilla',
  ) as Template | undefined;
  if (
    !template ||
    !sequence ||
    !nextFolio({
      prefijo: sequence['prefijo'],
      digitos: sequence['digitos'],
      corte: sequence['ultimoReservado'],
    })
  )
    return conflict('Revise la plantilla publicada y el último folio conciliado.');
  return {
    version: version as number,
    template,
    sequence: {
      prefijo: String(sequence['prefijo']),
      digitos: Number(sequence['digitos']),
      corte: Number(sequence['ultimoReservado']),
    },
  };
}
const stringField = (doc: DocumentSnapshot | undefined, k: string): string =>
  typeof doc?.get(k) === 'string' ? doc.get(k) : '';
export async function prepare(tx: Transaction, context: Context): Promise<Preparation> {
  if (context.record.get('folio'))
    return conflict('La emisión ya tiene un folio. Actualice la lista.');
  const { template, version } = await official(tx);
  const users = await tx.get(
    db
      .collection('usuarios')
      .where('activo', '==', true)
      .select('nombre')
      .limit(MAX_SUPPORTED_USERS + 1),
  );
  if (users.size > MAX_SUPPORTED_USERS) return conflict('Revise el tamaño del directorio.');
  const price = context.asset.get('precioCompra'),
    cents = typeof price === 'number' ? Math.round(price * 100) : null;
  const options = users.docs
    .map((u) => ({ id: u.id, nombre: stringField(u, 'nombre') }))
    .filter((u) => u.nombre.trim())
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return {
    plantillaVersion: version,
    usuarios: options,
    formulario: {
      clase: 'Equipo',
      estadoFisico: '',
      valorCentavos: cents !== null && Number.isSafeInteger(cents) && cents >= 0 ? cents : null,
      moneda: template.identidad.moneda,
      accesorios: '',
      observaciones: '',
      otorganteId: options.some((u) => u.id === template.otorgante.id) ? template.otorgante.id : '',
      vistoBuenoId: options.some((u) => u.id === template.vistoBueno.id)
        ? template.vistoBueno.id
        : '',
      cargoOtorgante: template.otorgante.cargo,
      cargoVistoBueno: template.vistoBueno.cargo,
    },
  };
}
export async function reviewData(tx: Transaction, context: Context, form: DocumentForm) {
  const { asset, custody } = context;
  const { template, version, sequence } = await official(tx);
  const modelId = custody.get('modeloId');
  if (!validDocumentId(modelId)) return conflict('Revise el modelo de la entrega.');
  const [giver, approver, model] = await tx.getAll(
    db.collection('usuarios').doc(form.otorganteId),
    db.collection('usuarios').doc(form.vistoBuenoId),
    db.collection('modelos_activos').doc(modelId),
  );
  if (
    giver?.get('activo') !== true ||
    approver?.get('activo') !== true ||
    !stringField(giver, 'nombre') ||
    !stringField(approver, 'nombre')
  )
    return conflict('Seleccione dos firmantes activos en el directorio.');
  const brandId = model?.get('fabricanteId');
  const brand = validDocumentId(brandId)
    ? await tx.get(db.collection('fabricantes').doc(brandId))
    : undefined;
  const data: DocumentSnapshotData = {
    entrega: {
      placa: stringField(asset, 'placa'),
      activo: stringField(asset, 'nombre'),
      serie: stringField(asset, 'numeroSerie'),
      categoria: stringField(custody, 'categoriaNombre'),
      marca: stringField(brand, 'nombre'),
      modelo: stringField(custody, 'modeloNombre'),
      area: stringField(custody, 'areaNombre'),
      campus: stringField(custody, 'campusCodigo'),
      receptor: stringField(custody, 'nombre'),
      entrega: custody.get('fechaEntrega').toDate().toISOString(),
    },
    formulario: form,
    otorgante: stringField(giver, 'nombre'),
    vistoBueno: stringField(approver, 'nombre'),
    plantillaVersion: version,
  };
  const info = model?.get('imagen');
  const image =
    template.mostrar.imagen && validDocumentId(info?.version)
      ? {
          path: assetModelImagePaths(modelId, {
            storageLayout: info.storageLayout === 'versioned-v2' ? 'versioned-v2' : 'legacy-v1',
            version: info.version,
          }).thumbnail,
          generation:
            typeof info.thumbnailGeneration === 'string' ? info.thumbnailGeneration : undefined,
        }
      : null;
  const fingerprint = sha(
    JSON.stringify([
      context.record.id,
      data,
      asset.updateTime?.toMillis(),
      model?.updateTime?.toMillis(),
      version,
      image,
      sequence['prefijo'],
      sequence['digitos'],
    ]),
  );
  return { template, data, image, fingerprint, sequence };
}
