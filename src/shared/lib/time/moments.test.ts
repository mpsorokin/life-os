import { describe, expect, it } from 'vitest';
import { DEFAULT_FORMATS, formatsStore } from './formats.ts';
import { clockOf, minuteOf, momentAt, toDay } from './moments.ts';

it('reads the clock of the device', () => {
  const moment = new Date(2026, 11, 24, 7, 30);
  expect(toDay(moment)).toBe('2026-12-24');
  expect(clockOf(moment)).toBe('07:30');
  expect(minuteOf(moment.getTime())).toBe(450);
  expect(momentAt('2026-12-24', 450)).toBe(moment.getTime());
});

describe('a chosen time zone', () => {
  const BUCHAREST = 'Europe/Bucharest';
  const NEW_YORK = 'America/New_York';

  it('has its own day and time', () => {
    const moment = new Date('2026-12-31T22:30:00Z');
    expect([toDay(moment, BUCHAREST), clockOf(moment, BUCHAREST)]).toEqual([
      '2027-01-01',
      '00:30',
    ]);
    expect([toDay(moment, NEW_YORK), clockOf(moment, NEW_YORK)]).toEqual([
      '2026-12-31',
      '17:30',
    ]);
  });

  it('is used by default once chosen', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, zone: NEW_YORK });
    expect(toDay(new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31');
    formatsStore.set(DEFAULT_FORMATS);
  });

  it('turns a time back into a moment around a clock change', () => {
    const at = (day: string, hour: number, zone: string) =>
      new Date(momentAt(day, hour * 60, zone)).toISOString().slice(0, 16);
    expect(at('2027-03-28', 0, BUCHAREST)).toBe('2027-03-27T22:00');
    expect(at('2027-03-28', 2.5, BUCHAREST)).toBe('2027-03-28T00:30');
    // 03:30 does not exist that night, it becomes 04:30.
    expect(at('2027-03-28', 3.5, BUCHAREST)).toBe('2027-03-28T01:30');
    expect(at('2027-03-28', 4.5, BUCHAREST)).toBe('2027-03-28T01:30');
    expect(at('2027-03-14', 1.5, NEW_YORK)).toBe('2027-03-14T06:30');
    expect(at('2027-03-14', 3.5, NEW_YORK)).toBe('2027-03-14T07:30');
    expect(at('2026-10-25', 12, BUCHAREST)).toBe('2026-10-25T10:00');
  });
});
