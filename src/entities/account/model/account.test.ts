import { describe, expect, it } from 'vitest';
import { DAY, weekOf } from '@/shared/lib/index.ts';
import {
  availableOn,
  DEFAULT_CALENDAR,
  hoursError,
  offHours,
  planError,
  readCalendar,
  shownDays,
} from './calendar.ts';
import { formatLoad, parseLoad } from './load.ts';
import { DEFAULT_PROFILE, initialsOf, readProfile } from './profile.ts';
import {
  formatWeight,
  parseWeight,
  weightChange,
  weightHint,
} from './weight.ts';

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

  it('tells a change by the numbers on the screen', () => {
    expect(weightChange(80.1, 81, 'kg')).toBe('Down 0.9 kg');
    expect(weightChange(81, 80.1, 'kg')).toBe('Up 0.9 kg');
    expect(weightChange(80.01, 80.04, 'kg')).toBe('No change');
    // 80.0 and 80.1 on the screen, though they are closer than that
    expect(weightChange(80.04, 80.06, 'kg')).toBe('Down 0.1 kg');
    expect(weightChange(80, 81, 'lb')).toBe('Down 2.2 lb');
  });

  it('names what the field takes, and takes it', () => {
    expect(weightHint('kg')).toBe('A weight from 20 to 400 kg');
    expect(weightHint('lb')).toBe('A weight from 44.1 to 881.8 lb');
    for (const text of ['44.1', '881.8'])
      expect(parseWeight(text, 'lb')).not.toBeNull();
  });
});

describe('the weight on a bar', () => {
  it('is read with a comma, a dot or an unfinished comma', () => {
    const read = { '42,5': 42.5, '42,': 42, ' 2.5 ': 2.5, '0': 0, ',5': 0.5 };
    for (const [text, kg] of Object.entries(read))
      expect(parseLoad(text)).toBe(kg);
    expect(parseLoad('1.25')).toBe(1.25);
    for (const text of ['', ',', '-5', '1e2', '4,2,5', 'abc', '1001'])
      expect(parseLoad(text)).toBeNull();
  });

  it('comes back as typed in both units', () => {
    for (const units of ['kg', 'lb'] as const)
      for (let hundredths = 0; hundredths <= 100_000; hundredths += 5) {
        const text = String(hundredths / 100);
        const kg = parseLoad(text, units);
        if (kg === null || formatLoad(kg, units) !== text)
          expect(kg === null ? null : formatLoad(kg, units)).toBe(text);
      }
    expect(parseLoad('45', 'lb')).toBe(20.4117);
    expect(formatLoad(42.5, 'lb')).toBe('93.7');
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

describe('time for plans', () => {
  const span = (from: number, to: number) => ({
    start: from * 60,
    end: to * 60,
  });

  it('is one window without working hours, maybe into the night', () => {
    expect(availableOn(DEFAULT_CALENDAR, THURSDAY).all).toEqual([span(8, 22)]);
    const late = { ...DEFAULT_CALENDAR, planFrom: '13:00', planTo: '02:00' };
    expect(availableOn(late, THURSDAY).all).toEqual([
      { start: 13 * 60, end: DAY + 120 },
    ]);
  });

  it('is split into work and the rest, the break belongs to neither', () => {
    expect(availableOn(work, THURSDAY)).toEqual({
      all: [span(8, 14), span(15, 22)],
      work: [span(11, 14), span(15, 20)],
      personal: [span(8, 11), span(20, 22)],
    });
    expect(availableOn(work, '2026-12-26').work).toBeNull();
  });

  it('leaves nothing on a day off', () => {
    const off = { ...DEFAULT_CALENDAR, planDays: [1] };
    expect(availableOn(off, THURSDAY).all).toEqual([]);
    expect(availableOn({ ...work, planDays: [1] }, THURSDAY).all).toHaveLength(
      2,
    );
  });

  it('has to have two ends', () => {
    expect(planError(DEFAULT_CALENDAR)).toBeNull();
    expect(planError({ ...DEFAULT_CALENDAR, planTo: '' })).toMatch(/end/);
    expect(planError({ ...DEFAULT_CALENDAR, planTo: '08:00' })).toMatch(
      /differ/,
    );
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
