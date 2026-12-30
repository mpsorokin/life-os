// The catalogue lives in the address: a reload, the way back from a text and a link to it
// show the same.
import { hasRules, readRules, type Rules } from './rules.ts';
import type { Shelf } from './shelves.ts';

const LISTS = ['language', 'category', 'level', 'topic', 'status'] as const;
const FLAGS = ['audio', 'favorites', 'rested'] as const;

export const rulesIn = (params: URLSearchParams): Rules =>
  readRules({
    ...Object.fromEntries(LISTS.map((key) => [key, params.getAll(key)])),
    ...Object.fromEntries(FLAGS.map((key) => [key, params.has(key)])),
    length: params.get('length'),
  });

export function withRules(
  params: URLSearchParams,
  rules: Rules,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of [...LISTS, ...FLAGS, 'length']) next.delete(key);
  for (const key of LISTS)
    for (const value of rules[key]) next.append(key, value);
  for (const key of FLAGS) if (rules[key]) next.set(key, '1');
  if (rules.length) next.set('length', rules.length);
  return next;
}

export function withValue(
  params: URLSearchParams,
  key: 'q' | 'sort' | 'view' | 'shelf' | 'tab',
  value: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value);
  else next.delete(key);
  return next;
}

// Another place of the library. How the list looks stays, what was looked for goes.
export function placeOf(
  params: URLSearchParams,
  place: { rules?: Rules; shelf?: Shelf; tab?: 'shelves' | 'goals' },
): URLSearchParams {
  let next = new URLSearchParams();
  for (const key of ['sort', 'view']) {
    // The roadmap has its own default order, independent of the catalog.
    if (
      key === 'sort' &&
      (params.get('tab') === 'goals') !== (place.tab === 'goals')
    )
      continue;
    const value = params.get(key);
    if (value) next.set(key, value);
  }
  if (place.shelf) next.set('shelf', place.shelf.id);
  if (place.tab) next.set('tab', place.tab);
  const rules = place.shelf?.rules ?? place.rules;
  if (rules) next = withRules(next, rules);
  return next;
}

export const isFiltered = (params: URLSearchParams) =>
  !!params.get('q')?.trim() || params.has('shelf') || hasRules(rulesIn(params));
