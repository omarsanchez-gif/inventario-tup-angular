export const documentStates = {
  anulada: 'Anulada',
  pendiente: 'Pendiente',
  por_firmar: 'Por firmar y entregar',
  firmada_entregada: 'Firmada y entregada',
} as const;
export type DocumentState = keyof typeof documentStates;
export interface DeliveryConfirmation {
  firmas: boolean;
  entrega: boolean;
  fechaEfectiva: string;
  observaciones: string;
}
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Cancun',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export const deliveryDay = (date: Date) => formatter.format(date);
export function validConfirmation(input: DeliveryConfirmation, firstDay: string, today: string) {
  const day = input.fechaEfectiva;
  return (
    input.firmas === true &&
    input.entrega === true &&
    typeof day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/u.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day &&
    day >= firstDay &&
    day <= today &&
    typeof input.observaciones === 'string' &&
    input.observaciones.length <= 1500
  );
}

export interface HistoryEvent {
  accion: string;
  fecha: string;
  operador: string;
  folio?: string;
  detalle?: string;
  originalAnulado?: string;
}
export function closureLabel(state: DocumentState, replacement = false) {
  if (state === 'pendiente' && replacement) return 'Cerrada sin sustitución';
  if (state === 'pendiente') return 'Cerrada sin emisión';
  if (state === 'por_firmar') return 'Cerrada sin confirmación';
  return 'Cerrada';
}
