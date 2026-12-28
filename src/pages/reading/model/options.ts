import type { IndexedDocument } from '@/entities/reading/index.ts';
import { category, language, topicName } from './labels.ts';

export type Option = readonly [value: string, name: string];
export type Options = Record<
  'language' | 'category' | 'level' | 'topic',
  Option[]
>;

// What there is to choose from: only what some text has. Topics start with the most used.
export function optionsOf(index: readonly IndexedDocument[]): Options {
  const byName = (values: string[], name: (value: string) => string) =>
    [...new Set(values)]
      .map((value): Option => [value, name(value)])
      .sort(([, a], [, b]) => (a < b ? -1 : 1));
  const used = new Map<string, number>();
  for (const { topics } of index)
    for (const topic of topics) used.set(topic, (used.get(topic) ?? 0) + 1);
  return {
    language: byName(
      index.map(({ doc }) => doc.language),
      language,
    ),
    category: byName(
      index.map(({ doc }) => doc.category),
      category,
    ),
    level: byName(
      index.flatMap(({ levels }) => levels),
      (level) => level,
    ),
    topic: [...used]
      .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))
      .map(([topic]) => [topic, topicName(topic)]),
  };
}
