export const weekdays = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;
export interface WindowHours {
  dia: number;
  inicio: string;
  fin: string;
  cupo: number;
}
export interface WeeklyHours {
  revision: number;
  franjas: WindowHours[];
}
export interface AvailableHours {
  revision: number;
  franjas: (WindowHours & { disponibles: number; pasada: boolean })[];
}
export type HoursRequest =
  | { operation: 'readHours' }
  | ({ operation: 'saveHours' } & WeeklyHours)
  | { operation: 'availability'; fecha: string };
export const maxSlots = 336;
export const maxCapacity = 9999;
export const interval = (row: WindowHours) => row.inicio + '-' + row.fin;
export const showInterval = (key?: string) => key?.replace('-', ' – ') ?? '';
export const validTime = (time: unknown): time is string =>
  typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/u.test(time);
export function validInterval(key: unknown): key is string {
  if (typeof key !== 'string' || key.length !== 11) return false;
  const [a, b] = key.split('-');
  return validTime(a) && validTime(b) && a < b;
}
export function sortedSlots(rows: WindowHours[]) {
  return [...rows].sort((a, b) => a.dia - b.dia || a.inicio.localeCompare(b.inicio));
}
export function hoursProblem(rows: WindowHours[]): string {
  if (!Array.isArray(rows) || !rows.length || rows.length > maxSlots)
    return 'Incluya entre 1 y 336 franjas semanales.';
  for (const row of rows) {
    if (
      !row ||
      Object.keys(row).length !== 4 ||
      !Number.isInteger(row.dia) ||
      row.dia < 1 ||
      row.dia > 7
    )
      return 'Seleccione un día de la semana válido.';
    if (!validTime(row.inicio) || !validTime(row.fin) || row.inicio >= row.fin)
      return 'La hora de inicio debe ser anterior al fin en el mismo día.';
    if (!Number.isInteger(row.cupo) || row.cupo < 1 || row.cupo > maxCapacity)
      return 'El cupo debe ser un número entero de 1 a 9999.';
  }
  let previous: WindowHours | undefined;
  for (const row of sortedSlots(rows)) {
    if (previous?.dia === row.dia && row.inicio < previous.fin)
      return 'Hay franjas que se traslapan el día ' + weekdays[row.dia - 1] + '.';
    previous = row;
  }
  return '';
}
export type Occupancy = Record<string, number>;
// Earlier weekly schedules may have used different boundaries. Count the peak
// concurrent bookings within this interval, not the sum of disjoint periods.
export function freePlaces(row: WindowHours, occupied: Occupancy) {
  const changes = new Map<string, number>();
  for (const [slot, count] of Object.entries(occupied)) {
    const start = slot.slice(0, 5),
      end = slot.slice(6);
    if (end <= row.inicio || start >= row.fin) continue;
    changes.set(start, (changes.get(start) ?? 0) + count);
    changes.set(end, (changes.get(end) ?? 0) - count);
  }
  let peak = 0,
    n = 0;
  for (const key of [...changes.keys()].sort()) {
    n += changes.get(key)!;
    peak = Math.max(peak, n);
  }
  return Math.max(0, row.cupo - peak);
}
const localTime = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Cancun',
});
export function visitCanBeAnswered(
  date: string,
  slot: string | undefined,
  today: string,
  now: Date,
) {
  return date > today || (date === today && (!slot || slot.slice(0, 5) > localTime.format(now)));
}
export function dailyHours(
  hours: WeeklyHours,
  date: string,
  occupied: Occupancy,
  today: string,
  now: Date,
): AvailableHours {
  const day = new Date(date + 'T12:00:00Z').getUTCDay() || 7;
  const time = localTime.format(now);
  return {
    revision: hours.revision,
    franjas: hours.franjas
      .filter((r) => r.dia === day)
      .map((r) => ({
        ...r,
        disponibles: freePlaces(r, occupied),
        pasada: date < today || (date === today && r.inicio <= time),
      })),
  };
}
