import { afterEach, expect, it } from 'vitest';
import { DEFAULT_FORMATS, formatsStore } from './formats.ts';
import { dayWindow, isNight, minuteIn, momentAt, planDay } from './moments.ts';
import { commonSpans, mergeSpans, withoutSpans } from './spans.ts';

afterEach(() => formatsStore.set(DEFAULT_FORMATS));

it('keeps the evening until the end of the day in the settings', () => {
  const at = (minute: number) => momentAt('2026-12-26', minute);
  expect(planDay(at(30))).toBe('2026-12-26');
  formatsStore.set({ ...DEFAULT_FORMATS, dayEnds: 180 });
  expect([30, 179, 180].map((minute) => planDay(at(minute)))).toEqual([
    '2026-12-25',
    '2026-12-25',
    '2026-12-26',
  ]);
  expect(minuteIn('2026-12-25', at(30))).toBe(1470);
  expect(dayWindow()).toEqual({ start: 180, end: 1620 });
  expect(['02:59', '03:00', null].map(isNight)).toEqual([true, false, false]);
});

it('ends by the clock of the chosen zone when the clocks change', () => {
  formatsStore.set({
    ...DEFAULT_FORMATS,
    dayEnds: 180,
    zone: 'Europe/Bucharest',
  });
  // In spring 02:59 is followed by 04:00.
  expect(planDay(Date.parse('2027-03-28T00:59:00Z'))).toBe('2027-03-27');
  expect(planDay(Date.parse('2027-03-28T01:00:00Z'))).toBe('2027-03-28');
});

it('joins, cuts and compares pieces of time', () => {
  const span = (start: number, end: number) => ({ start, end });
  expect(mergeSpans([span(5, 9), span(1, 3), span(3, 4), span(7, 8)])).toEqual([
    span(1, 4),
    span(5, 9),
  ]);
  expect(
    withoutSpans([span(0, 10)], [span(2, 4), span(3, 5), span(9, 12)]),
  ).toEqual([span(0, 2), span(5, 9)]);
  expect(commonSpans([span(0, 10)], [span(-5, 2), span(8, 20)])).toEqual([
    span(0, 2),
    span(8, 10),
  ]);
});
