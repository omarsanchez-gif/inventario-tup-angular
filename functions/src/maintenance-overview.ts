export interface VisitFilters {
  page: number;
  search: string;
  areaId: string;
}
export interface VisitRow {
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
