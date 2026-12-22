export type VisitMode = 'programadas' | 'realizadas' | 'pendientes' | 'regularizar';
export interface VisitFilters {
  vista?: VisitMode;
  page: number;
  search: string;
  areaId: string;
}
export const replyLabels = {
  ninguna: 'Sin invitación',
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  cambiada: 'Cambio confirmado',
} as const;
export interface CancelVisit {
  operation: 'cancelVisit';
  visitaId: string;
  areaId: string;
  version: number;
  versionActividades: number;
  solicitudId: string;
  motivo: string;
}
export interface VisitRow {
  versionActividades?: number;
  soloCancelacion?: boolean;
  version?: number;
  cierre?: { fechaRealizada: string; pendientes: number; total: number };
  respuesta?: keyof typeof replyLabels;
  franja?: string;
  id: string;
  fecha: string;
  placa: string;
  equipo: string;
  areaId: string;
  area: string;
  custodio: string | null;
}
export interface VisitList {
  porRegularizar?: number;
  items: VisitRow[];
  areas: { id: string; nombre: string }[];
  total: number;
  page: number;
  sinAreas: boolean;
}
export function formatVisitDate(iso: string): string {
  return iso.split('-').reverse().join('/');
}

export interface VisitPdfRequest {
  franja?: string;
  operation: 'visitPdf';
  visitaId: string;
  areaId: string;
  fecha: string;
}
export interface VisitPdfResult {
  pdfBase64: string;
  placa: string;
  plantillaVersion: number;
}

export const personalReplyLabels = { ...replyLabels, vencida: 'Plazo vencido' } as const;
export interface PersonalVisitFilters {
  operation: 'listMine';
  vista: 'programadas' | 'realizadas';
  page: number;
  search: string;
}
export interface PersonalVisit {
  fecha: string;
  placa: string;
  equipo: string;
  franja?: string;
  respuesta?: keyof typeof personalReplyLabels;
  invitacionId?: string;
  observaciones?: string;
}
export interface PersonalVisitList {
  items: PersonalVisit[];
  page: number;
  total: number;
}

export interface AssetHistoryRequest {
  operation: 'assetHistory';
  activoId: string;
  view: 'activo' | 'historico';
  page: number;
}

export interface AssetMaintenanceHistory {
  programada: { fecha: string; franja?: string } | null;
  items: {
    fechaRealizada: string;
    tecnico: string;
    area: string;
    observaciones: string;
    pendientes: number;
    total: number;
  }[];
  total: number;
  page: number;
}
