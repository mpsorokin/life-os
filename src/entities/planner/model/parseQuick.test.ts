import { expect, it } from 'vitest';
import { parseQuick } from './parseQuick.ts';

const THURSDAY = '2026-12-24';
const parse = (text: string) => parseQuick(text, THURSDAY);

it.each([
  ['зал вт 19:00', 'Зал', '2026-12-29', '19:00', 'gym'],
  ['созвон завтра в 11', 'Созвон', '2026-12-25', '11:00', 'life'],
  ['решить задачу в пятницу', 'Решить задачу', '2026-12-25', null, 'alg'],
  ['React послезавтра, 9:30', 'React', '2026-12-26', '09:30', 'front'],
  ['созвон 10:00', 'Созвон', THURSDAY, '10:00', 'life'],
  ['зал чт', 'Зал', THURSDAY, null, 'gym'],
  ['купить 2 билета', 'Купить 2 билета', null, null, 'life'],
  ['съездить в офис', 'Съездить в офис', null, null, 'life'],
])('«%s»', (text, title, date, time, dir) => {
  expect(parse(text)).toEqual({ title, date, time, dir });
});

it.each([
  ['отчёт до пт 18:00', { due: { date: '2026-12-25', time: '18:00' } }],
  ['отчёт до пт в 18', { due: { date: '2026-12-25', time: '18:00' } }],
  ['отчёт до завтра', { due: { date: '2026-12-25', time: null } }],
  ['отчёт до 18:00', { due: { date: THURSDAY, time: '18:00' } }],
  [
    'отчёт завтра 10:00 до пн',
    {
      date: '2026-12-25',
      time: '10:00',
      due: { date: '2026-12-28', time: null },
    },
  ],
  ['отчёт на неделе', { week: '2026-12-21' }],
  ['отчёт на следующей неделе', { week: '2026-12-28' }],
  [
    'отчёт каждый пн 10:00',
    {
      date: '2026-12-28',
      time: '10:00',
      rule: { unit: 'week', every: 1, days: [1] },
    },
  ],
  [
    'отчёт по выходным',
    { date: '2026-12-26', rule: { unit: 'week', every: 1, days: [6, 7] } },
  ],
  [
    'отчёт каждый день 9:00',
    { date: THURSDAY, time: '09:00', rule: { unit: 'day', every: 1 } },
  ],
  [
    'отчёт каждую неделю',
    { week: '2026-12-21', rule: { unit: 'week', every: 1 } },
  ],
])('срок, неделя и повтор: «%s»', (text, parts) => {
  expect(parse(text)).toEqual({
    title: 'Отчёт',
    date: null,
    time: null,
    dir: 'life',
    ...parts,
  });
});

it.each(['Составить план на неделю', 'Читать до 20 страниц', 'Поднять до 18'])(
  'не принимает за срок: «%s»',
  (text) => {
    expect(parse(text)).toEqual({
      title: text,
      date: null,
      time: null,
      dir: 'life',
    });
  },
);

it('без названия дела нет', () => {
  expect(parse('  ').title).toBe('');
  expect(parse('завтра 10:00').title).toBe('');
});
