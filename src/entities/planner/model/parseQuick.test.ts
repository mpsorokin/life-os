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

it('без названия дела нет', () => {
  expect(parse('  ').title).toBe('');
  expect(parse('завтра 10:00').title).toBe('');
});
