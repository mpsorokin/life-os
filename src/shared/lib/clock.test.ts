import { expect, it } from 'vitest';
import { clockOf, minuteOf, toMinutes, toTime } from './clock.ts';

it('turns a time into minutes and back', () => {
  expect(toMinutes('09:05')).toBe(545);
  expect(toTime(545)).toBe('09:05');
  expect(toTime(24 * 60)).toBe('00:00');
});

it('reads the local time of a moment', () => {
  const moment = new Date(2026, 11, 24, 7, 30);
  expect(clockOf(moment)).toBe('07:30');
  expect(minuteOf(moment.getTime())).toBe(450);
});
