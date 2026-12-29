// What a catalogue shows and what a saved shelf keeps: the same set of rules.
import { isRecord, isSame, isText } from '@/shared/lib/index.ts';
import type { DocumentInfo } from './content.ts';
import { levelsOf } from './levels.ts';
import { topicOf } from './topics.ts';

export const statuses = ['Unread', 'Reading', 'Completed'] as const;
export type Status = (typeof statuses)[number];

export const lengths = ['up-to-5', 'up-to-15', 'over-15'] as const;
export type Length = (typeof lengths)[number];

// One value of a group is enough, all groups count together. An empty group is no rule.
export type Rules = {
  language: string[];
  category: string[];
  level: string[]; // single levels, never a range
  topic: string[];
  status: Status[];
  length: Length | null;
  audio: boolean; // has a recording. The voice of the device is not one
  favorites: boolean;
  rested: boolean; // completed more than RESTED days ago
};
export type RuleList = 'language' | 'category' | 'level' | 'topic' | 'status';

export const noRules: Rules = {
  language: [],
  category: [],
  level: [],
  topic: [],
  status: [],
  length: null,
  audio: false,
  favorites: false,
  rested: false,
};

export const RESTED = 30; // days
const DAY = 86_400_000; // ms

// From the device or the address: what is not known is left out. Always in one order,
// so that equal rules are equal texts.
export function readRules(raw: unknown): Rules {
  if (!isRecord(raw)) return noRules;
  const list = (value: unknown, each: (text: string) => string[]) =>
    Array.isArray(value)
      ? [
          ...new Set(
            value
              .filter((item): item is string => isText(item) && !!item)
              .flatMap(each),
          ),
        ].sort()
      : [];
  const same = (text: string) => [text];
  return {
    language: list(raw.language, same),
    category: list(raw.category, same),
    level: list(raw.level, levelsOf),
    topic: list(raw.topic, (text) => [topicOf(text)]),
    status: statuses.filter(
      (status) => Array.isArray(raw.status) && raw.status.includes(status),
    ),
    length: lengths.find((length) => length === raw.length) ?? null,
    audio: raw.audio === true,
    favorites: raw.favorites === true,
    rested: raw.rested === true,
  };
}

export const hasRules = (rules: Rules) => !isSame(rules, noRules);

export const toggled = (rules: Rules, key: RuleList, value: string): Rules => {
  const list: string[] = rules[key];
  return readRules({
    ...rules,
    [key]: list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value],
  });
};

// Only one length at a time: the same one again takes it away.
export const withLength = (rules: Rules, value: string): Rules => ({
  ...rules,
  length:
    lengths.find((length) => length === value && length !== rules.length) ??
    null,
});

/* The index: what every search and every shelf needs of a text, worked out once */

export type IndexedDocument = {
  doc: DocumentInfo;
  text: string;
  levels: string[];
  topics: string[];
};

// "Noel" finds "Noël"
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const indexOf = (docs: readonly DocumentInfo[]): IndexedDocument[] =>
  docs.map((doc) => ({
    doc,
    text: plain([doc.title, doc.description, ...doc.tags].join('\n')),
    levels: levelsOf(doc.level),
    topics: [...new Set(doc.tags.map(topicOf))],
  }));

// Every word of the query, in any order
export function hasWords(query: string): (item: IndexedDocument) => boolean {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return ({ text }) => words.every((word) => text.includes(word));
}

// By the title and the tags alone: a search over everything has no room for a word that
// only a description has.
export function isCalled(query: string): (doc: DocumentInfo) => boolean {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return ({ title, tags }) => {
    const text = plain([title, ...tags].join('\n'));
    return words.length > 0 && words.every((word) => text.includes(word));
  };
}

const lengthFits = (length: Length, minutes: number) =>
  length === 'over-15'
    ? minutes > 15
    : minutes <= (length === 'up-to-5' ? 5 : 15);

const oneIn = (rule: readonly string[], values: readonly string[]) =>
  rule.length === 0 || values.some((value) => rule.includes(value));

export function fits(
  { doc, levels, topics }: IndexedDocument,
  record: { status: Status; favorite: boolean; completedAt?: number },
  rules: Rules,
  now: number,
): boolean {
  return (
    oneIn(rules.language, [doc.language]) &&
    oneIn(rules.category, [doc.category]) &&
    oneIn(rules.level, levels) &&
    oneIn(rules.topic, topics) &&
    oneIn(rules.status, [record.status]) &&
    (!rules.length || lengthFits(rules.length, doc.minutes)) &&
    (!rules.audio || !!doc.audio) &&
    (!rules.favorites || record.favorite) &&
    (!rules.rested ||
      (record.status === 'Completed' &&
        record.completedAt !== undefined &&
        now - record.completedAt > RESTED * DAY))
  );
}
