import type { NoticeStatus } from './maintenance-schedule.js';
import type { ActivityRecord } from './maintenance-activities.js';

export const maxFindings = 30;
export interface Finding {
  descripcion: string;
  solucion: string | null;
  resueltoPor?: string;
  fechaResolucion?: string;
}
export interface ClosureDetails extends ActivityRecord {
  version: number;
  fechaRealizada: string;
  tecnico: string;
  avisoCorreo?: NoticeStatus;
  observaciones: string;
  hallazgos: Finding[];
}
type Target = { visitaId: string; areaId: string };
type Write = Target & { solicitudId: string; version: number };
export type ClosureRequest =
  | (Target & { operation: 'readClosure' })
  | (Write & {
      operation: 'closeVisit';
      fechaRealizada: string;
      versionActividades: number;
      sinAnomalias?: true;
      observaciones: string;
      hallazgos: string[];
    })
  | (Write & { operation: 'resolveFinding'; indice: number; solucion: string });

export function canConfirmAll(record: ActivityRecord): boolean {
  return (
    record.versionActividades === 0 &&
    record.actividades.length > 0 &&
    record.actividades.every((a) => a.estado === 'pendiente' && !a.observacion)
  );
}

export function findingSummary(pending: number, total: number) {
  if (!total) return 'Sin hallazgos';
  if (!pending) return 'Todos resueltos';
  return pending + ' de ' + total + (pending === 1 ? ' pendiente' : ' pendientes');
}
