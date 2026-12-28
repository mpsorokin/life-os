// A saved shelf is a name and rules, never a list of texts: a new text that fits is on
// it at once.
import { isRecord, isText } from '@/shared/lib/index.ts';
import { validId } from './content.ts';
import { noRules, readRules, type Rules } from './rules.ts';

export type Shelf = { id: string; name: string; rules: Rules };

const shelf = (id: string, name: string, rules: Partial<Rules>): Shelf => ({
  id,
  name,
  rules: readRules({ ...noRules, ...rules }),
});

// What a library starts with. They can be changed and deleted like any other.
export const firstShelves: Shelf[] = [
  shelf('morning-chinese', 'Morning Chinese', {
    language: ['zh'],
    level: ['HSK 1–2'],
    length: 'up-to-5',
    status: ['Unread'],
  }),
  shelf('chinese-challenge', 'Chinese Challenge', {
    language: ['zh'],
    level: ['HSK 3'],
    category: ['stories'],
  }),
  shelf('french-breakfast', 'French Breakfast', {
    language: ['fr'],
    level: ['B1–B2'],
    category: ['newspapers'],
    length: 'up-to-15',
  }),
  shelf('french-stories', 'French Stories', {
    language: ['fr'],
    level: ['B1–B2'],
    category: ['stories'],
  }),
  shelf('listening-practice', 'Listening Practice', { audio: true }),
  shelf('asian-life', 'Asian Life', {
    topic: ['thailand', 'china', 'vietnam'],
  }),
  shelf('engineering', 'Engineering', {
    topic: ['programming', 'architecture', 'ai'],
  }),
  shelf('weekend-reading', 'Weekend Reading', { length: 'over-15' }),
  shelf('read-again', 'Read Again', { rested: true }),
];

export function readShelves(raw: unknown): Shelf[] {
  if (raw === undefined) return firstShelves;
  if (!Array.isArray(raw)) throw new Error('Invalid shelves.');
  return raw.map((item: unknown) => {
    if (
      !isRecord(item) ||
      !validId(item.id) ||
      !isText(item.name) ||
      !String(item.name).trim()
    )
      throw new Error('Invalid shelf.');
    return {
      id: item.id,
      name: String(item.name),
      rules: readRules(item.rules),
    };
  });
}
