export interface ScheduledVisit {
  franja?: string;
  id: string;
  fecha: string;
  version: number;
}
export interface ScheduleEquipment {
  id: string;
  placa: string;
  nombre: string;
  area: string;
  custodio: string | null;
  visita: ScheduledVisit | null;
}
export type NoticeStatus =
  | 'simulado'
  | 'procesando'
  | 'aceptado'
  | 'fallido'
  | 'incierto'
  | 'sin_custodio'
  | 'sin_destinatario'
  | 'deshabilitado'
  | 'sin_registro';
export type ScheduleConfirmation = ScheduleEquipment & { avisoCorreo: NoticeStatus };
export type ScheduleCandidate = ScheduleEquipment & { areaId: string };
export type ScheduleRequest =
  | { operation: 'candidates' }
  | { operation: 'lookup'; placa: string }
  | {
      operation: 'save';
      activoId: string;
      areaId?: string;
      visitaId: string | null;
      version: number;
      fecha: string;
      franja?: string;
      revisionHorario?: number;
      solicitudId: string;
    };

export function validVisitDate(date: unknown): date is string {
  return (
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/u.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}
