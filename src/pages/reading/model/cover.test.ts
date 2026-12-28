import { expect, it } from 'vitest';
import type { DocumentInfo } from '@/entities/reading/index.ts';
import {
  chapterOf,
  coverCode,
  coverColor,
  emblemOf,
  hashOf,
  issueOf,
  kindOf,
  monogramOf,
  titleSize,
} from './cover.ts';

it('takes the colour and the code from the language', () => {
  expect(coverColor('zh-Hant')).toBe(coverColor('zh'));
  expect(coverCode('zh-Hant')).toBe('ZH');
  expect(coverColor('de')).toBe('#414141');
});

it('chooses the emblem of the narrower topic', () => {
  expect(emblemOf(['Travel', 'Thailand']).emblem).toBe('palm');
  expect(emblemOf(['travel', 'shanghai'])).toEqual({
    emblem: 'skyline',
    topic: 'shanghai',
  });
  expect(emblemOf(['friendship', 'winter']).emblem).toBe('letter');
  expect(emblemOf(['economics']).emblem).toBe('coin');
  expect(emblemOf(['gardening'])).toEqual({
    emblem: 'book',
    topic: 'gardening',
  });
  expect(emblemOf([])).toEqual({ emblem: 'book', topic: null });
});

it('draws an unknown type as General', () => {
  expect(kindOf('poems')).toBe('general');
  expect(kindOf('grammar')).toBe('grammar');
});

it('passes over the article in a monogram', () => {
  expect(monogramOf('The Quiet Power')).toBe('Q');
  expect(monogramOf('L’art de lire')).toBe('A');
  expect(monogramOf('Élan')).toBe('É');
  expect(monogramOf('…')).toBe('·');
});

it('names an issue and a chapter only when the text has them', () => {
  const paper = { id: 'journal-003', category: 'newspapers' } as DocumentInfo;
  expect(issueOf(paper)).toBe('003');
  expect(issueOf({ ...paper, id: 'life-in-2050' })).toBeNull();
  expect(issueOf({ ...paper, category: 'stories' })).toBeNull();
  expect(chapterOf('Chapter 4: Types')).toBe('4');
  expect(chapterOf('Types')).toBeNull();
});

it('keeps the frame of a text and makes room for a long title', () => {
  expect(hashOf('ho-chi-minh')).toBe(hashOf('ho-chi-minh'));
  expect(titleSize('新的一天')).toBeGreaterThan(
    titleSize('Donaudampfschifffahrtsgesellschaft'),
  );
});
