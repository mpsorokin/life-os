import { expect, it } from 'vitest';
import { parseQuick } from './parseQuick.ts';

const THURSDAY = '2026-12-24';
const parse = (text: string) => parseQuick(text, THURSDAY);

it.each([
  ['gym tue 19:00', 'Gym', '2026-12-29', '19:00', 'gym'],
  ['call tomorrow at 11', 'Call', '2026-12-25', '11:00', 'life'],
  ['solve a problem on Friday', 'Solve a problem', '2026-12-25', null, 'alg'],
  ['React sat, 9:30', 'React', '2026-12-26', '09:30', 'front'],
  ['call 10:00', 'Call', THURSDAY, '10:00', 'life'],
  ['call 7pm', 'Call', THURSDAY, '19:00', 'life'],
  ['call at 12:30am', 'Call', THURSDAY, '00:30', 'life'],
  ['call 13pm', 'Call 13pm', null, null, 'life'],
  ['gym thu', 'Gym', THURSDAY, null, 'gym'],
  ['buy 2 tickets', 'Buy 2 tickets', null, null, 'life'],
  ['look at flats on site', 'Look at flats on site', null, null, 'life'],
])('“%s”', (text, title, date, time, dir) => {
  expect(parse(text)).toEqual({ title, date, time, dir });
});

it.each([
  ['report by fri 18:00', { due: { date: '2026-12-25', time: '18:00' } }],
  ['report by fri at 18', { due: { date: '2026-12-25', time: '18:00' } }],
  ['report by tomorrow', { due: { date: '2026-12-25', time: null } }],
  ['report by 18:00', { due: { date: THURSDAY, time: '18:00' } }],
  [
    'report tomorrow 10:00 by mon',
    {
      date: '2026-12-25',
      time: '10:00',
      due: { date: '2026-12-28', time: null },
    },
  ],
  ['report this week', { week: '2026-12-21' }],
  ['report next week', { week: '2026-12-28' }],
  [
    'report every mon 10:00',
    {
      date: '2026-12-28',
      time: '10:00',
      rule: { unit: 'week', every: 1, days: [1] },
    },
  ],
  [
    'report on weekends',
    { date: '2026-12-26', rule: { unit: 'week', every: 1, days: [6, 7] } },
  ],
  [
    'report every weekday at 9',
    {
      date: THURSDAY,
      time: '09:00',
      rule: { unit: 'week', every: 1, days: [1, 2, 3, 4, 5] },
    },
  ],
  [
    'report every day 9:00',
    { date: THURSDAY, time: '09:00', rule: { unit: 'day', every: 1 } },
  ],
  [
    'report every week',
    { week: '2026-12-21', rule: { unit: 'week', every: 1 } },
  ],
])('a deadline, a week and a repeat: “%s”', (text, parts) => {
  expect(parse(text)).toEqual({
    title: 'Report',
    date: null,
    time: null,
    dir: 'life',
    ...parts,
  });
});

it.each([
  'Make a plan for next week',
  'Make a plan for the week',
  'Read by page 20',
  'Drop by 18',
  'Tidy up every room',
])('is not about time: “%s”', (text) => {
  expect(parse(text)).toEqual({
    title: text,
    date: null,
    time: null,
    dir: 'life',
  });
});

it('there is no task without a title', () => {
  expect(parse('  ').title).toBe('');
  expect(parse('tomorrow 10:00').title).toBe('');
});
