export const activities = [
  { id: 'limpieza', label: 'Limpiar la pantalla, el teclado, el mouse y la carcasa.' },
  { id: 'conectores', label: 'Revisar los cables, los conectores y los puertos.' },
  { id: 'disco', label: 'Revisar el espacio libre y el estado de salud del disco.' },
  {
    id: 'optimizacion',
    label:
      'Verificar la optimización programada del SSD o disco mecánico y el resultado de la última ejecución.',
  },
  { id: 'sistema', label: 'Actualizar el sistema operativo.' },
  { id: 'inicio', label: 'Revisar los programas que se ejecutan al iniciar el equipo.' },
  { id: 'office', label: 'Comprobar que Office LTSC esté activado.' },
  { id: 'red', label: 'Verificar la red y los periféricos utilizados.' },
  {
    id: 'arranque',
    label: 'Comprobar el arranque y la respuesta de las aplicaciones de uso habitual.',
  },
] as const;
export type ActivityId = string;
export interface ActivityDefinition {
  id: string;
  label: string;
}
export type ActivityStatus = 'pendiente' | 'realizada' | 'noAplica';
export interface ActivityAnswer {
  id: ActivityId;
  estado: ActivityStatus;
  observacion: string;
}
export interface ActivityRecord {
  definiciones?: ActivityDefinition[];
  plantillaVersion?: number;
  versionActividades: number;
  actividades: ActivityAnswer[];
}
interface VisitTarget {
  visitaId: string;
  areaId: string;
}
export type ActivityRequest =
  | (VisitTarget & { operation: 'readActivities' })
  | (VisitTarget & ActivityRecord & { operation: 'saveActivities'; solicitudId: string });
export function emptyActivities(
  definitions: readonly ActivityDefinition[] = activities,
): ActivityAnswer[] {
  return definitions.map(({ id }) => ({ id, estado: 'pendiente', observacion: '' }));
}
export const maxObservationLength = 1000;
export function normalizeAnswers(
  value: unknown,
  definitions: readonly ActivityDefinition[] = activities,
): ActivityAnswer[] | null {
  if (!Array.isArray(value) || value.length !== definitions.length) return null;
  const answers: ActivityAnswer[] = [];
  for (const { id } of definitions) {
    const answer = value.find((v) => v && v.id === id);
    if (
      !answer ||
      Object.keys(answer).length !== 3 ||
      !['pendiente', 'realizada', 'noAplica'].includes(answer.estado) ||
      typeof answer.observacion !== 'string' ||
      answer.observacion.length > maxObservationLength
    )
      return null;
    const observacion = answer.observacion.trim();
    if (answer.estado === 'noAplica' && !observacion) return null;
    answers.push({ id, estado: answer.estado, observacion });
  }
  return answers;
}
