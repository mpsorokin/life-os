import {
  fits,
  hasWords,
  stateOf,
  type IndexedDocument,
  type ReadingState,
  type Rules,
} from '@/entities/reading/index.ts';

export const sorts = {
  newest: 'Newest first',
  recent: 'Recently opened',
  title: 'Title A–Z',
  short: 'Shortest first',
  long: 'Longest first',
} as const;
export type Sort = keyof typeof sorts;
export const sortIn = (params: URLSearchParams): Sort => {
  const sort = params.get('sort') ?? '';
  return Object.hasOwn(sorts, sort) ? (sort as Sort) : 'newest';
};

// One for all: making it anew for every pair takes most of the time of a long list.
const byName = new Intl.Collator('en', { numeric: true });

export function found(
  index: readonly IndexedDocument[],
  state: ReadingState,
  query: { rules: Rules; text: string; sort: Sort; now: number },
): IndexedDocument[] {
  const { rules, text, sort, now } = query;
  const isNamed = hasWords(text);
  const openedAt = ({ doc }: IndexedDocument) =>
    stateOf(state, doc.id).openedAt;
  return index
    .filter(
      (item) =>
        isNamed(item) && fits(item, stateOf(state, item.doc.id), rules, now),
    )
    .sort((a, b) => {
      switch (sort) {
        case 'title':
          return byName.compare(a.doc.title, b.doc.title);
        case 'short':
          return a.doc.minutes - b.doc.minutes;
        case 'long':
          return b.doc.minutes - a.doc.minutes;
        case 'recent':
          return openedAt(b) - openedAt(a);
        case 'newest':
          return a.doc.createdAt < b.doc.createdAt
            ? 1
            : a.doc.createdAt > b.doc.createdAt
              ? -1
              : 0;
      }
    });
}

export const countOf = (
  index: readonly IndexedDocument[],
  state: ReadingState,
  rules: Rules,
  now: number,
) =>
  index.filter((item) => fits(item, stateOf(state, item.doc.id), rules, now))
    .length;

// Started and not finished, the last opened first
const ON_SHELF = 6;
export const startedBooks = (
  index: readonly IndexedDocument[],
  state: ReadingState,
) =>
  index
    .map(({ doc }) => ({ doc, record: stateOf(state, doc.id) }))
    .filter(({ record }) => record.status === 'Reading')
    .sort((a, b) => b.record.openedAt - a.record.openedAt)
    .slice(0, ON_SHELF);
