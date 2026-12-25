import { expect, it, vi } from 'vitest';
import { indexBy } from './indexBy.ts';

interface Item {
  id: number;
  day: string | null;
}
const LIST: Item[] = [
  { id: 1, day: 'mon' },
  { id: 2, day: null },
  { id: 3, day: 'tue' },
  { id: 4, day: 'mon' },
];

it('finds items by a key in the order of the list', () => {
  const onDay = indexBy<Item>(({ day }) => day);
  expect(onDay(LIST, 'mon').map(({ id }) => id)).toEqual([1, 4]);
  expect(onDay(LIST, 'sun')).toEqual([]);
});

it('goes through a list once and through a new one again', () => {
  const keyOf = vi.fn(({ day }: Item) => day);
  const onDay = indexBy(keyOf);
  onDay(LIST, 'mon');
  onDay(LIST, 'tue');
  expect(keyOf).toHaveBeenCalledTimes(LIST.length);
  expect(onDay([...LIST, { id: 5, day: 'mon' }], 'mon')).toHaveLength(3);
});
