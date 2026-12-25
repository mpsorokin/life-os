import { describe, expect, it } from 'vitest';
import { weekOf } from '@/shared/lib/index.ts';
import {
  DEFAULT_CALENDAR,
  hoursError,
  offHours,
  readCalendar,
  shownDays,
} from './calendar.ts';
import { DEFAULT_PROFILE, initialsOf, readProfile } from './profile.ts';
import { formatWeight, parseWeight } from './weight.ts';

const THURSDAY = '2026-12-24';
const work = {
  ...DEFAULT_CALENDAR,
  work: true,
  workFrom: '11:00',
  workTo: '20:00',
  breakFrom: '14:00',
  breakTo: '15:00',
};

describe('reading', () => {
  it('keeps the good fields and replaces the broken ones', () => {
    expect(readProfile(null)).toEqual(DEFAULT_PROFILE);
    expect(
      readProfile({ name: 'Alex', units: 'stone', photo: 'https://x/y.png' }),
    ).toEqual({ ...DEFAULT_PROFILE, name: 'Alex' });
    expect(
      readCalendar({
        step: 7,
        shownFrom: 540,
        workDays: [1, 9],
        view: 'month',
      }),
    ).toEqual({ ...DEFAULT_CALENDAR, shownFrom: 540, view: 'month' });
  });
});

it('takes the initials of a name', () => {
  expect(['', 'alex', ' Alex  Morgan Lee'].map(initialsOf)).toEqual([
    '',
    'A',
    'AM',
  ]);
});

describe('weight', () => {
  it('reads kilograms with a comma or a dot', () => {
    expect(parseWeight('80,2')).toBe(80.2);
    expect(parseWeight(' 80.26 ')).toBe(80.3);
    expect(formatWeight(80)).toBe('80.0');
    for (const text of ['', 'abc', '80.', '10', '500', '-80', '8e1'])
      expect(parseWeight(text)).toBeNull();
  });

  it('gives back every pound as it was typed', () => {
    for (let tenths = 1000; tenths < 3000; tenths++) {
      const text = (tenths / 10).toFixed(1);
      expect(formatWeight(parseWeight(text, 'lb') ?? 0, 'lb')).toBe(text);
    }
    expect(parseWeight('176.4', 'lb')).toBe(80.01);
  });
});

describe('working hours', () => {
  it('are off until asked for', () => {
    expect(offHours(DEFAULT_CALENDAR, THURSDAY)).toEqual([]);
  });

  it('leave the morning, the break and the evening', () => {
    expect(offHours(work, THURSDAY)).toEqual([
      { start: 0, end: 660 },
      { start: 840, end: 900 },
      { start: 1200, end: 1440 },
    ]);
    expect(offHours(work, '2026-12-26')).toEqual([{ start: 0, end: 1440 }]);
  });

  it('have to make sense', () => {
    expect(hoursError(work)).toBeNull();
    expect(hoursError({ ...work, workTo: '10:00' })).toMatch(/end after/);
    expect(hoursError({ ...work, breakTo: '' })).toMatch(/both ends/);
    expect(hoursError({ ...work, breakTo: '21:00' })).toMatch(/inside/);
  });
});

it('hides only the weekend days that hold nothing', () => {
  const week = weekOf(THURSDAY);
  const none = () => false;
  expect(shownDays(week, DEFAULT_CALENDAR, none)).toHaveLength(7);
  const hidden = { ...DEFAULT_CALENDAR, weekends: false };
  expect(shownDays(week, hidden, none)).toHaveLength(5);
  expect(shownDays(week, hidden, (day) => day === '2026-12-27')).toEqual([
    ...week.slice(0, 5),
    '2026-12-27',
  ]);
});
