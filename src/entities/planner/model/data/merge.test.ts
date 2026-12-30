import { expect, it } from 'vitest';
import { mergeValues } from './merge.ts';

const step = (id: string, done = false) => ({ id, done });

it('keeps what each side has changed', () => {
  const base = { name: 'A', steps: [step('1'), step('2')] };
  const mine = { ...base, steps: [step('1', true), step('2')] };
  const theirs = { name: 'B', steps: [step('1'), step('2', true)] };
  const both = { name: 'B', steps: [step('1', true), step('2', true)] };
  expect(mergeValues(base, mine, theirs)).toEqual(both);
  expect(mergeValues(base, mine, both)).toEqual(both); // done twice
});

it('takes in new entries, and leaves out the deleted ones', () => {
  const base = [step('1'), step('2')];
  expect(
    mergeValues(base, [step('2'), step('mine')], [...base, step('theirs')]),
  ).toEqual([step('2'), step('theirs'), step('mine')]);
});

it('keeps my order if I have changed it', () => {
  const [a, b, c] = [step('a'), step('b'), step('c')];
  expect(mergeValues([a, b], [b, a], [a, b, c])).toEqual([b, a, c]);
});

it('takes my value where both have changed the same one', () => {
  expect(mergeValues({ a: 1 }, { a: 2 }, { a: 3 })).toEqual({ a: 2 });
  expect(mergeValues(['x'], ['y'], ['z'])).toEqual(['y']);
});

it('clears a field that I have cleared', () => {
  const base = { id: '1', theory: 'a' };
  expect(mergeValues(base, { id: '1' }, { ...base, practice: 'b' })).toEqual({
    id: '1',
    practice: 'b',
  });
});

it('joins two entries that were both new', () => {
  const review = (day: string) => ({ day, grade: 'yes' });
  expect(
    mergeValues(
      undefined,
      { id: '1', reviews: [review('2026-12-25')] },
      { id: '1', theory: 'a', reviews: [review('2026-12-24')] },
    ),
  ).toEqual({
    id: '1',
    theory: 'a',
    reviews: [review('2026-12-24'), review('2026-12-25')],
  });
});
