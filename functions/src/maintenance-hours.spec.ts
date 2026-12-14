import { describe, expect, it } from 'vitest';
import {
  dailyHours,
  freePlaces,
  hoursProblem,
  validInterval,
  type WindowHours,
} from './maintenance-hours.js';

const first = { dia: 1, inicio: '09:00', fin: '10:00', cupo: 3 };
describe('Horario institucional', () => {
  it('MAN-017 validates weekly boundaries and adjacent intervals independently per day', () => {
    const next = { ...first, inicio: '10:00', fin: '12:00' };
    expect(hoursProblem([next, { ...first, dia: 2 }, first])).toBe('');
    for (const patch of [
      { dia: 8 },
      { inicio: '9:00' },
      { inicio: '09:61' },
      { inicio: '10:00' },
      { fin: '24:00' },
      { cupo: 0 },
      { cupo: 1.5 },
      { cupo: 10000 },
      { extra: 1 },
    ]) {
      expect(hoursProblem([{ ...first, ...patch }])).not.toBe('');
    }
    for (const rows of [
      [],
      [null] as unknown as WindowHours[],
      [first, first],
      [next, { ...first, fin: '10:01' }],
      Array(337).fill(first),
    ])
      expect(hoursProblem(rows)).not.toBe('');
    expect(validInterval('10:00-09:00')).toBe(false);
    expect(validInterval('09:00-10:00')).toBe(true);
  });
  it('MAN-018 disables a slot at its start in Cancun and keeps future weeks independent', () => {
    const week = { revision: 1, franjas: [first] },
      today = '2026-12-14',
      now = new Date('2026-12-14T14:00:00Z');
    expect(dailyHours(week, today, { '09:00-10:00': 2 }, today, now).franjas[0]).toMatchObject({
      pasada: true,
      disponibles: 1,
    });
    expect(dailyHours(week, today, {}, today, new Date(+now - 1)).franjas[0].pasada).toBe(false);
    expect(dailyHours(week, '2026-12-21', {}, today, now).franjas[0]).toMatchObject({
      pasada: false,
      disponibles: 3,
    });
    expect(dailyHours(week, '2026-12-15', {}, today, now).franjas).toEqual([]);
  });
  it('MAN-019 respects overlapping earlier reservations without adding disjoint peaks', () => {
    const old = { '08:00-09:00': 9, '08:30-09:30': 2, '09:30-10:30': 1, '10:00-11:00': 5 };
    expect(freePlaces(first, old)).toBe(1);
    expect(freePlaces(first, { ...old, '09:29-09:31': 1 })).toBe(0);
    expect(freePlaces({ ...first, cupo: 1 }, old)).toBe(0);
  });
});
