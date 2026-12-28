// A cover is made of what the catalogue already knows of a text, so a new one needs no
// picture, and the same text always has the same cover.
import { topicOf, type DocumentInfo } from '@/entities/reading/index.ts';

const COLORS: Record<string, string> = {
  zh: '#782828',
  fr: '#203b60',
  en: '#174b38',
  ru: '#50365e',
};
const mainPart = (language: string) => language.split('-')[0] ?? language;
export const coverColor = (language: string) =>
  COLORS[mainPart(language)] ?? '#414141';
export const coverCode = (language: string) => mainPart(language).toUpperCase();

export const kinds = [
  'stories',
  'newspapers',
  'grammar',
  'general',
  'engineering',
  'tutorials',
] as const;
export type Kind = (typeof kinds)[number];
export const kindOf = (category: string): Kind =>
  kinds.find((kind) => kind === category) ?? 'general';

// The first line that has a tag of the text wins, so places and things stand before the
// wide topics: thailand + travel is a palm.
const EMBLEMS = [
  ['palm', ['thailand', 'phuket', 'bangkok']],
  ['skyline', ['shanghai']],
  ['cup', ['coffee', 'tea']],
  ['letter', ['relationships', 'friendship', 'love', 'family']],
  ['snowflake', ['winter', 'snow', 'christmas', 'new-year']],
  [
    'coin',
    [
      'finance',
      'economics',
      'economy',
      'money',
      'inflation',
      'budget',
      'wealth',
      'investing',
    ],
  ],
  ['column', ['history', 'archaeology']],
  ['chip', ['technology', 'programming', 'ai', 'saas']],
  [
    'atom',
    ['science', 'physics', 'chemistry', 'biology', 'biotechnology', 'medicine'],
  ],
  [
    'compass',
    [
      'productivity',
      'habits',
      'goals',
      'motivation',
      'discipline',
      'time-management',
      'personal-development',
      'self-development',
      'personal-systems',
    ],
  ],
  ['plane', ['travel', 'tourism', 'itinerary']],
] as const satisfies [string, string[]][];
export type Emblem = (typeof EMBLEMS)[number][0] | 'book';

// The emblem and the tag it comes from, which is the topic of the text in one word
export function emblemOf(tags: readonly string[]): {
  emblem: Emblem;
  topic: string | null;
} {
  const topics = tags.map(topicOf);
  for (const [emblem, names] of EMBLEMS) {
    const topic = topics.find((name) =>
      (names as readonly string[]).includes(name),
    );
    if (topic) return { emblem, topic };
  }
  return { emblem: 'book', topic: topics[0] ?? null };
}

// FNV-1a
export function hashOf(id: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1)
    hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return hash;
}

const ARTICLE =
  /^(?:(?:the|an?|le|la|les|une?|des|el|los|las|der|die|das)\s+|l['’])/iu;
export const monogramOf = (title: string) =>
  (/[\p{L}\p{N}]/u.exec(title.replace(ARTICLE, '')) ?? ['·'])[0].toUpperCase();

// Only what the text itself says: an issue ends its id, a chapter stands in the title.
export const issueOf = ({ id, category }: DocumentInfo) =>
  category === 'newspapers' ? (/-(\d{3})$/.exec(id)?.[1] ?? null) : null;
export const chapterOf = (title: string) =>
  /\b(?:chapter|part|lesson|chapitre|partie|leçon)\s+(\d+)/iu.exec(
    title,
  )?.[1] ?? null;

const HAN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
// The size of the title in hundredths of the width of the cover. A long title takes
// smaller letters, and so does a long word, which would not fit a line.
export function titleSize(title: string): number {
  const han = title.match(HAN)?.length ?? 0;
  const weight = title.length + han;
  const longest = Math.max(
    1,
    ...title
      .replace(HAN, ' ')
      .split(/[\s-]+/)
      .map((word) => word.length),
  );
  const byLength =
    weight <= 18 ? 12 : weight <= 34 ? 10.5 : weight <= 60 ? 9 : 7.5;
  return Math.min(byLength, Math.round(1150 / longest) / 10);
}
