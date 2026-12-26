import { expect, it } from 'vitest';
import { shareRead } from './studyNotes.ts';

it('reaches the whole text where the vocabulary starts', () => {
  expect(shareRead(0.25, 2)).toBe(0.5);
  expect(shareRead(0.5, 2)).toBe(1);
  expect(shareRead(0.9, 2)).toBe(1);
  expect(shareRead(0.9, 1)).toBe(0.9); // no vocabulary
  expect(shareRead(0, 500)).toBe(0); // a text that fits the screen
});
