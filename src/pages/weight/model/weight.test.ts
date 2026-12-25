import { expect, it } from 'vitest';
import { eachDay } from '@/shared/lib/index.ts';
import { rangeOf, readQuery } from './weight.ts';

const TODAY = '2026-12-24';
const read = (search: string) => readQuery(new URLSearchParams(search), TODAY);

it('takes a day of the past from the address and nothing else', () => {
  expect(read('')).toEqual({ day: TODAY, period: '42' });
  expect(read('day=2026-12-05&period=90')).toEqual({
    day: '2026-12-05',
    period: '90',
  });
  for (const day of ['2026-12-25', '2026-02-29', 'soon'])
    expect(read(`day=${day}`).day).toBe(TODAY);
  expect(read('period=7').period).toBe('42');
});

it('a period ends today and has as many days as it says', () => {
  expect(rangeOf('42', TODAY)).toEqual({ from: '2026-11-13', to: TODAY });
  for (const period of ['30', '42', '90', '365'] as const)
    expect(eachDay(rangeOf(period, TODAY))).toHaveLength(Number(period));
});
