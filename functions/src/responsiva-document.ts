import type { Template } from './responsiva-template.js';

export const conditions = ['Nuevo', 'Seminuevo', 'Usado', 'Con detalles'] as const;
export interface DocumentForm {
  clase: string;
  estadoFisico: string;
  valorCentavos: number | null;
  moneda: string;
  accesorios: string;
  observaciones: string;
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
  entrega: PrintedDelivery;
  formulario: DocumentForm;
  otorgante: string;
  vistoBueno: string;
  plantillaVersion: number;
}
export interface Preparation {
  formulario: DocumentForm;
  usuarios: { id: string; nombre: string }[];
  plantillaVersion: number;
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
export function printedValue(form: DocumentForm) {
  return form.valorCentavos === null
    ? 'Valor no informado'
    : new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: form.moneda,
        currencyDisplay: 'code',
      }).format(form.valorCentavos / 100);
}
export function documentVariables(data: DocumentSnapshotData, template: Template) {
  const { receptor, area, modelo, placa, entrega } = data.entrega;
  return {
    receptor,
    area,
    modelo,
    placa,
    fechaEntrega: printedDate(entrega, template.identidad.fecha),
    valor: printedValue(data.formulario),
  };
}
