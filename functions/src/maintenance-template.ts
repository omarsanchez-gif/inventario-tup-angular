import { activities, type ActivityDefinition } from './maintenance-activities.js';

export const templateFields = [
  { key: 'institucion', label: 'Institución', limit: 120, required: true },
  { key: 'unidad', label: 'Unidad responsable', limit: 120, required: true },
  { key: 'titulo', label: 'Título', limit: 140, required: true },
  { key: 'instrucciones', label: 'Instrucciones', limit: 600, required: false },
  { key: 'constancia', label: 'Constancia de recepción', limit: 600, required: false },
  { key: 'firmaTecnico', label: 'Firma del técnico', limit: 100, required: true },
  { key: 'firmaUsuario', label: 'Firma de quien recibe', limit: 100, required: true },
  { key: 'pie', label: 'Pie de página', limit: 300, required: false },
] as const;
export const logos = [
  { key: 'logoInstitucion', label: 'Logotipo institucional' },
  { key: 'logoUnidad', label: 'Logotipo de la unidad' },
] as const;
export type TextKey = (typeof templateFields)[number]['key'];
export type LogoKey = (typeof logos)[number]['key'];
export type MaintenanceTemplate = Record<TextKey | LogoKey, string> & {
  actividades: ActivityDefinition[];
};
export function initialTemplate(): MaintenanceTemplate {
  return {
    institucion: 'Tecnológico Universitario Playacar',
    unidad: 'Coordinación de Sistemas',
    titulo: 'Mantenimiento preventivo de equipos',
    instrucciones: '',
    constancia: '',
    pie: '',
    firmaTecnico: 'Firma del responsable',
    firmaUsuario: 'Firma del administrativo',
    logoInstitucion: '',
    logoUnidad: '',
    actividades: activities.map((row) => ({ ...row })),
  };
}

export const maxActivities = 30;
export const maxLabelLength = 240;
export function validDefinitions(rows: unknown): rows is ActivityDefinition[] {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > maxActivities) return false;
  const labels = new Set<string>(),
    ids = new Set<string>();
  for (const row of rows) {
    if (
      !row ||
      Object.keys(row).length !== 2 ||
      typeof row.id !== 'string' ||
      !/^[a-z0-9-]{1,64}$/u.test(row.id) ||
      ids.has(row.id) ||
      typeof row.label !== 'string' ||
      row.label.length > maxLabelLength
    )
      return false;
    const normalized = row.label.normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' ');
    if (!normalized || labels.has(normalized)) return false;
    labels.add(normalized);
    ids.add(row.id);
  }
  return true;
}
export function templateProblem(t: MaintenanceTemplate): string {
  if (
    !t ||
    typeof t !== 'object' ||
    Object.keys(t).length !== templateFields.length + logos.length + 1
  )
    return 'Revise la estructura de la plantilla.';
  for (const field of templateFields) {
    const value = t[field.key];
    if (
      typeof value !== 'string' ||
      value.length > field.limit ||
      (field.required && !value.trim())
    )
      return 'Revise el campo «' + field.label + '».';
  }
  for (const logo of logos)
    if (typeof t[logo.key] !== 'string' || t[logo.key].length > 1400000)
      return 'Revise los logotipos.';
  if (!validDefinitions(t.actividades))
    return 'Incluya de 1 a 30 actividades distintas, con un texto de hasta 240 caracteres por actividad.';
  return '';
}
