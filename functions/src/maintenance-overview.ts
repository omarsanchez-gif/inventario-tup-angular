export type VisitMode = 'programadas' | 'realizadas' | 'pendientes';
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
export interface VisitRow {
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
