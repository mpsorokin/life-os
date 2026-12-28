import { expect, it } from 'vitest';
import type { DocumentInfo } from './content.ts';
import { levelRanges, levelsOf } from './levels.ts';
import {
  fits,
  hasRules,
  hasWords,
  indexOf,
  noRules,
  readRules,
  toggled,
  withLength,
  type IndexedDocument,
  type Rules,
} from './rules.ts';
import { firstShelves, readShelves } from './shelves.ts';

const NOW = Date.parse('2026-12-28');
const DAY = 86_400_000;

function text(change: Partial<DocumentInfo> = {}): IndexedDocument {
  const [item] = indexOf([
    {
      id: 'text',
      title: 'Noël à Annecy',
      description: 'A winter walk',
      language: 'fr',
      category: 'stories',
      level: 'B1–B2',
      tags: ['Travel'],
      createdAt: '2026-12-25',
      updatedAt: '2026-12-25',
      path: 'french/stories/text.md',
      words: 100,
      minutes: 5,
      ...change,
    },
  ]);
  if (!item) throw new Error('No text');
  return item;
}
const unread = { status: 'Unread', favorite: false } as const;
const isOn = (item: IndexedDocument, rules: Partial<Rules>, record = {}) =>
  fits(
    item,
    { ...unread, ...record },
    readRules({ ...noRules, ...rules }),
    NOW,
  );
const shelf = (id: string) => {
  const found = firstShelves.find((other) => other.id === id);
  if (!found) throw new Error('No shelf');
  return found.rules;
};

it('takes a range of levels for each of them, whatever the dash', () => {
  expect(levelsOf('HSK 1–2')).toEqual(['HSK 1', 'HSK 2']);
  expect(levelsOf('hsk 1 - 2')).toEqual(['HSK 1', 'HSK 2']);
  expect(levelsOf('B2-C1')).toEqual(['B2', 'C1']);
  expect(levelsOf('Advanced')).toEqual(['Advanced']);
  expect(levelsOf('C1–A1')).toEqual(['C1-A1']);
  expect(
    levelRanges(['B1', 'B2', 'HSK 1', 'HSK 2', 'HSK 4', 'Advanced']).map(
      ({ label }) => label,
    ),
  ).toEqual(['HSK 1–2', 'HSK 4', 'B1–B2', 'Advanced']);
});

it('finds HSK 1, HSK 2 and HSK 1–2 by the rule HSK 1–2', () => {
  for (const level of ['HSK 1', 'HSK 2', 'HSK 1-2'])
    expect(isOn(text({ level }), { level: ['HSK 1–2'] })).toBe(true);
  expect(isOn(text({ level: 'HSK 3' }), { level: ['HSK 1–2'] })).toBe(false);
});

it('needs one value of a group and every group', () => {
  expect(isOn(text(), { language: ['zh', 'fr'] })).toBe(true);
  expect(isOn(text(), { language: ['fr'], category: ['grammar'] })).toBe(false);
  expect(isOn(text(), { topic: ['TRAVEL', 'food'] })).toBe(true);
});

it('counts the edges of the reading time', () => {
  expect(isOn(text({ minutes: 5 }), { length: 'up-to-5' })).toBe(true);
  expect(isOn(text({ minutes: 6 }), { length: 'up-to-5' })).toBe(false);
  expect(isOn(text({ minutes: 15 }), { length: 'over-15' })).toBe(false);
  expect(isOn(text({ minutes: 16 }), { length: 'over-15' })).toBe(true);
});

it('puts a text on Read Again thirty days after it was completed', () => {
  const rules = shelf('read-again');
  const done = (days: number) => ({
    status: 'Completed',
    completedAt: NOW - days * DAY,
  });
  expect(isOn(text(), rules, done(31))).toBe(true);
  expect(isOn(text(), rules, done(30))).toBe(false);
  expect(isOn(text(), rules, { completedAt: 0 })).toBe(false);
});

it('fills the first shelves by their rules', () => {
  const chinese = text({ language: 'zh', level: 'HSK 2', minutes: 5 });
  expect(isOn(chinese, shelf('morning-chinese'))).toBe(true);
  expect(isOn(chinese, shelf('morning-chinese'), { status: 'Reading' })).toBe(
    false,
  );
  expect(isOn(text(), shelf('listening-practice'))).toBe(false);
  expect(
    isOn(text({ audio: 'french/a.mp3' }), shelf('listening-practice')),
  ).toBe(true);
  expect(isOn(text({ tags: ['Vietnam'] }), shelf('asian-life'))).toBe(true);
  expect(isOn(text({ tags: ['ai-agents'] }), shelf('engineering'))).toBe(true);
});

it('searches titles, descriptions and tags without accents', () => {
  expect(hasWords('noel WINTER travel')(text())).toBe(true);
  expect(hasWords('noel summer')(text())).toBe(false);
  expect(hasWords('  ')(text())).toBe(true);
});

it('keeps one order of the rules and drops what is unknown', () => {
  const one = toggled(toggled(noRules, 'language', 'zh'), 'language', 'fr');
  const other = toggled(toggled(noRules, 'language', 'fr'), 'language', 'zh');
  expect(one).toEqual(other);
  expect(
    hasRules(toggled(toggled(one, 'language', 'zh'), 'language', 'fr')),
  ).toBe(false);
  expect(readRules({ status: ['Lost'], length: 'huge', audio: 1 })).toEqual(
    noRules,
  );
  const short = withLength(noRules, 'up-to-5');
  expect(short.length).toBe('up-to-5');
  expect(withLength(short, 'up-to-5')).toEqual(noRules);
});

it('starts with the first shelves and keeps an empty list empty', () => {
  expect(readShelves(undefined)).toBe(firstShelves);
  expect(readShelves([])).toEqual([]);
  expect(readShelves(JSON.parse(JSON.stringify(firstShelves)))).toEqual(
    firstShelves,
  );
  expect(() => readShelves([{ id: '../x', name: 'X' }])).toThrow();
});
