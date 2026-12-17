import type { Signer, Template } from './responsiva-template.js';

export const conditions = ['Nuevo', 'Seminuevo', 'Usado', 'Con detalles'] as const;
export interface DeliveryInput {
  clase: string;
  estadoFisico: string;
  accesorios: string;
  observaciones: string;
}
export interface DocumentForm extends DeliveryInput {
  valorCentavos: number | null;
  moneda: string;
  otorganteId: string;
  vistoBuenoId: string;
  cargoOtorgante: string;
  cargoVistoBueno: string;
}
export interface PrintedDelivery {
  placa: string;
  activo: string;
  serie: string;
  categoria: string;
  marca: string;
  modelo: string;
  area: string;
  campus: string;
  receptor: string;
  entrega: string;
}
export interface DocumentSnapshotData {
  origenValor?: 'precioCompra';
  entrega: PrintedDelivery;
  formulario: DocumentForm;
  otorgante: string;
  vistoBueno: string;
  plantillaVersion: number;
}
export interface OfficialDetails {
  plantillaVersion: number;
  precioCompraCentavos: number | null;
  moneda: string;
  otorgante: Signer;
  vistoBueno: Signer;
}
export interface Preparation extends OfficialDetails {
  formulario: DeliveryInput;
}
export interface PdfBytes {
  pdf: string;
  nombre: string;
}
export function printedDate(iso: string, format: string) {
  const long = format === 'largo';
  const date = new Intl.DateTimeFormat('es-MX', {
    timeZone: 'America/Cancun',
    year: 'numeric',
    month: long ? 'long' : '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
  return format === 'dd-MM-yyyy' ? date.replaceAll('/', '-') : date;
}
export function formatPrice(cents: number | null, currency: string, missing = 'Sin registrar') {
  return cents === null
    ? missing
    : new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency,
        currencyDisplay: 'code',
      }).format(cents / 100);
}
export function documentVariables(data: DocumentSnapshotData, template: Template) {
  const { receptor, area, modelo, placa, entrega } = data.entrega;
  return {
    receptor,
    area,
    modelo,
    placa,
    fechaEntrega: printedDate(entrega, template.identidad.fecha),
    valor: formatPrice(
      data.formulario.valorCentavos,
      data.formulario.moneda,
      data.origenValor ? 'Sin registrar' : 'Valor no informado',
    ),
  };
}

export type PersonalView = 'vigentes' | 'historico';
export interface PersonalItem {
  id: string;
  folio: string;
  placa: string;
  activo: string;
  fechaEntrega: string;
  estadoFisico: (typeof conditions)[number] | null;
  estado: 'por_firmar' | 'firmada_entregada' | 'anulada';
}
export interface PersonalPage {
  items: PersonalItem[];
  total: number;
  page: number;
}
