import { createHash } from 'node:crypto';
import type { DocumentSnapshot, Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { firestore as db } from './authorization-runtime.js';
import type { AdminIdentity } from './admin-users.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, validDocumentId } from './inventory-scope.js';
import { covers, matchesCustody, emissionSlot } from './responsiva-scope.js';
import { assetModelImagePaths } from './asset-model-image-storage.js';
import {
  conditions,
  type DeliveryInput,
  type OfficialDetails,
  type DocumentSnapshotData,
  type Preparation,
} from './responsiva-document.js';
import { nextFolio, type Template } from './responsiva-template.js';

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
export function deliveryFields(f: DeliveryInput): DeliveryInput {
  return {
    clase: f.clase,
    estadoFisico: f.estadoFisico,
    accesorios: f.accesorios.trim(),
    observaciones: f.observaciones.trim(),
  };
}
export function parseForm(raw: unknown): DeliveryInput {
  exact(raw, ['clase', 'estadoFisico', 'accesorios', 'observaciones']);
  const { clase, estadoFisico, accesorios, observaciones } = raw;
  if (
    typeof clase !== 'string' ||
    !['Equipo', 'Herramienta'].includes(clase) ||
    typeof estadoFisico !== 'string' ||
    !conditions.some((v) => v === estadoFisico) ||
    typeof accesorios !== 'string' ||
    !accesorios.trim() ||
    accesorios.length > 1500 ||
    typeof observaciones !== 'string' ||
    observaciones.length > 1500
  )
    return invalid();
  return deliveryFields({ clase, estadoFisico, accesorios, observaciones });
}
export async function access(
  tx: Transaction,
  caller: AdminIdentity,
  id: string,
  permission: 'ver' | 'generar' | 'confirmarEntrega' | 'anular',
) {
  const profiles = await tx.get(db.collection('usuarios').where('uid', '==', caller.uid).limit(2));
  const profile = profiles.size === 1 ? profiles.docs[0] : undefined,
    data = profile?.data();
  if (
    !data ||
    data['rol'] !== caller.role ||
    !canonicalPermissionFromData(data, 'responsivas', 'ver') ||
    !canonicalPermissionFromData(data, 'responsivas', permission)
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
    !custody?.exists ||
    !matchesCustody(record, custody, asset.id) ||
    (custody.get('fechaDevolucion')
      ? permission !== 'ver' && permission !== 'anular'
      : asset.get('custodiaId') !== custody.id || asset.get('asignado') !== true)
  )
    return unavailable();
  return {
    record,
    asset,
    custody,
    operator: profile!.id,
    operatorName: String(data['nombre'] ?? profile!.id),
  };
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
async function officialDetails(
  tx: Transaction,
  asset: DocumentSnapshot,
  template: Template,
  version: number,
): Promise<OfficialDetails> {
  const signers = [template.otorgante, template.vistoBueno];
  const users = await tx.getAll(...signers.map((s) => db.collection('usuarios').doc(s.id)));
  for (const [i, signer] of signers.entries()) {
    if (users[i]?.get('activo') !== true || users[i]?.get('nombre') !== signer.nombre)
      return conflict(
        'Revise el firmante «' +
          signer.etiqueta +
          '» y vuelva a publicar la plantilla en Configuraciones → Responsivas.',
      );
  }
  const price = asset.get('precioCompra');
  let cents: number | null = null;
  if (price != null) {
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 0)
      return conflict('Revise el precio de compra en Activos.');
    const decimal = new Intl.NumberFormat('en-US', {
      useGrouping: false,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
    cents = Number(decimal.replace('.', ''));
    if (!Number.isSafeInteger(cents)) return conflict('Revise el precio de compra en Activos.');
  }
  return {
    plantillaVersion: version,
    precioCompraCentavos: cents,
    moneda: template.identidad.moneda,
    otorgante: template.otorgante,
    vistoBueno: template.vistoBueno,
  };
}
export async function prepare(tx: Transaction, context: Context): Promise<Preparation> {
  if (context.record.get('folio'))
    return conflict('La emisión ya tiene un folio. Actualice la lista.');
  const { template, version } = await official(tx);
  return {
    ...(await officialDetails(tx, context.asset, template, version)),
    formulario: { clase: 'Equipo', estadoFisico: '', accesorios: '', observaciones: '' },
  };
}
export async function reviewData(tx: Transaction, context: Context, form: DeliveryInput) {
  const { asset, custody } = context;
  const { template, version, sequence } = await official(tx);
  const details = await officialDetails(tx, asset, template, version);
  const modelId = custody.get('modeloId');
  if (!validDocumentId(modelId)) return conflict('Revise el modelo de la entrega.');
  const model = await tx.get(db.collection('modelos_activos').doc(modelId));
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
    origenValor: 'precioCompra',
    formulario: {
      ...form,
      valorCentavos: details.precioCompraCentavos,
      moneda: details.moneda,
      otorganteId: details.otorgante.id,
      vistoBuenoId: details.vistoBueno.id,
      cargoOtorgante: details.otorgante.cargo,
      cargoVistoBueno: details.vistoBueno.cargo,
    },
    otorgante: details.otorgante.nombre,
    vistoBueno: details.vistoBueno.nombre,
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
      ...(emissionSlot(context.record) === 'inicial' ? [] : [emissionSlot(context.record)]),
      data,
      asset.updateTime?.toMillis(),
      model?.updateTime?.toMillis(),
      version,
      image,
      sequence['prefijo'],
      sequence['digitos'],
    ]),
  );
  return { template, data, image, fingerprint, sequence, details };
}
