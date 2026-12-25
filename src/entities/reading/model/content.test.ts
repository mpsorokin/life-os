import { expect, it } from 'vitest';
import { readManifest, splitDocument } from './content.ts';

const doc = {
  id: 'morning',
  title: 'Morning',
  description: 'The morning paper',
  language: 'fr',
  category: 'newspapers',
  level: 'B1',
  tags: ['food'],
  createdAt: '2026-02-01',
  updatedAt: '2026-02-03',
  path: 'french/newspapers/morning.md',
  words: 300,
  minutes: 2,
};
it('accepts UTF-8 and strips only the initial YAML block', () => {
  expect(
    splitDocument('\uFEFF---\r\nid: morning\r\n---\r\n中文\n\n---\nText').body,
  ).toBe('中文\n\n---\nText');
  expect(() => splitDocument('---\nid: test\n---\n ')).toThrow('Empty');
  expect(() => splitDocument('Hello')).toThrow('YAML');
});
it('rejects invalid metadata, paths, duplicates and extra content', () => {
  expect(readManifest([doc])).toEqual([doc]);
  expect(() => readManifest([doc, doc])).toThrow('Duplicate');
  for (const patch of [
    { path: '../private.md' },
    { path: 'https://example.com/doc.md' },
    { tags: [null] },
    { id: 'a b' },
    { language: '@' },
    { title: ' ' },
    { createdAt: '2026-02-30' },
    { updatedAt: '2025-01-01' },
    { body: 'text' },
  ]) {
    expect(() => readManifest([{ ...doc, ...patch }])).toThrow();
  }
});
