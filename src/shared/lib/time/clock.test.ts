import { expect, it } from 'vitest';
import { hourLabel, timeLabel, toMinutes, toTime } from './clock.ts';
import { formatsStore, DEFAULT_FORMATS } from './formats.ts';

it('turns a time into minutes and back', () => {
  expect(toMinutes('09:05')).toBe(545);
  expect(toTime(545)).toBe('09:05');
  expect(toTime(24 * 60)).toBe('00:00');
});

it('writes a time by the 12-hour clock', () => {
  expect(timeLabel('07:05')).toBe('07:05');
  expect(
    ['00:00', '07:05', '12:30', '19:00'].map((time) => timeLabel(time, '12')),
  ).toEqual(['12:00 AM', '7:05 AM', '12:30 PM', '7:00 PM']);

  expect([540, 1440].map(hourLabel)).toEqual(['9:00', '0:00']);
  formatsStore.set({ ...DEFAULT_FORMATS, clock: '12' });
  expect([540, 720, 1440].map(hourLabel)).toEqual(['9 AM', '12 PM', '12 AM']);
  formatsStore.set(DEFAULT_FORMATS);
});
