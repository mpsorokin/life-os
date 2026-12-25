import { expect, it } from 'vitest';
import { titleFor } from './titleFor.ts';

it.each([
  [0, 'Good night'],
  [5, 'Good morning'],
  [12, 'Good afternoon'],
  [18, 'Good evening'],
  [23, 'Good evening'],
])('greets by the time of day at %i:00', (hour, title) => {
  expect(titleFor('2027-01-01', '2027-01-01', hour)).toBe(title);
});

it('greets by name only today', () => {
  expect(titleFor('2027-01-01', '2027-01-01', 9, 'Alex')).toBe(
    'Good morning, Alex',
  );
  expect(titleFor('2027-01-02', '2027-01-01', 9, 'Alex')).toBe(
    'Plan for the day',
  );
});

it('tells the past from the future', () => {
  expect(titleFor('2026-12-31', '2027-01-01', 12)).toBe('How the day went');
  expect(titleFor('2027-01-02', '2027-01-01', 12)).toBe('Plan for the day');
});
