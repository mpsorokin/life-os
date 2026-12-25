import { describe, expect, it } from 'vitest';
import {
  addDays,
  dayAndMonth,
  isDay,
  monthName,
  monthStart,
  monthWeeks,
  shortDate,
  toDay,
  weekLabel,
  weekOf,
  weekdayName,
  weekdayOf,
  weekdayShort,
} from './dates.ts';

describe('dates', () => {
  it('takes the local day late in the evening and right after midnight', () => {
    expect(toDay(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(toDay(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
  });

  it('goes over the new year and a leap February', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('goes through every day of 2027 without gaps or repeats', () => {
    let day = '2027-01-01';
    const seen = new Set<string>();
    while (day < '2028-01-01') {
      seen.add(day);
      day = addDays(day, 1);
    }
    expect(seen.size).toBe(365);
  });

  it('starts the week on Monday', () => {
    const week = weekOf('2027-01-03'); // Sunday
    expect(week[0]).toBe('2026-12-28');
    expect(week[6]).toBe('2027-01-03');
    expect(weekdayOf('2027-01-03')).toBe(7);
  });

  it('names days and months', () => {
    expect(weekdayShort('2026-12-24')).toBe('Thu');
    expect(weekdayName('2026-12-24')).toBe('Thursday');
    expect(monthName('2026-12-24')).toBe('December');
    expect(dayAndMonth('2027-05-09')).toBe('9 May');
    expect(shortDate('2026-12-24')).toBe('Thu, 24 December');
    expect(weekLabel('2026-12-24')).toBe('21–27 December');
    expect(weekLabel('2026-12-31')).toBe('28 December – 3 January');
  });

  it('tells a real date from a lookalike', () => {
    expect(isDay('2027-02-28')).toBe(true);
    for (const bad of [null, '', '2027-02-30', '2027-13-01', '27-1-1', 'x'])
      expect(isDay(bad)).toBe(false);
  });

  it('goes through months over the new year and collects the weeks of a month', () => {
    expect(monthStart('2026-12-31', 1)).toBe('2027-01-01');
    expect(monthStart('2027-01-31', -1)).toBe('2026-12-01');
    const december = monthWeeks('2026-12-24');
    expect(december).toHaveLength(5);
    expect(december[0]?.[0]).toBe('2026-11-30');
    expect(december.at(-1)?.at(-1)).toBe('2027-01-03');
    expect(monthWeeks('2027-02-10')).toHaveLength(4); // Monday to Sunday exactly
  });
});
