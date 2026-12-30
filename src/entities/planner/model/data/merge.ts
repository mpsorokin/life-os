// One value changed in two tabs. What each of them has changed since `base` is kept, down
// to a single field, so a step ticked in one tab stays next to a step ticked in another.
// Where both changed the same field, it is `mine`.
import { isRecord, isSame } from '@/shared/lib/index.ts';

type Item = Record<string, unknown>;

// Steps and skills go by their id, repeats of a lesson by their day.
const keyOf = ({ id, day }: Item) => id ?? day;
const isKeyed = (value: unknown): value is Item[] =>
  Array.isArray(value) &&
  value.every((item) => isRecord(item) && typeof keyOf(item) === 'string');
const byKey = (items: Item[]) =>
  new Map(items.map((item) => [keyOf(item), item]));

function mergeLists(base: Item[], mine: Item[], theirs: Item[]): unknown[] {
  const [old, own, other] = [byKey(base), byKey(mine), byKey(theirs)];
  const stayed = [...own.keys()].filter((key) => old.has(key));
  const isMoved = !isSame(
    stayed,
    [...old.keys()].filter((key) => own.has(key)),
  );
  const keys = new Set(
    isMoved
      ? [...own.keys(), ...other.keys()]
      : [...other.keys(), ...own.keys()],
  );
  return [...keys]
    .map((key) => mergeValues(old.get(key), own.get(key), other.get(key)))
    .filter((item) => item !== undefined);
}

export function mergeValues(
  base: unknown,
  mine: unknown,
  theirs: unknown,
): unknown {
  if (isSame(mine, base)) return theirs;
  if (isSame(theirs, base) || isSame(theirs, mine)) return mine;
  if (isKeyed(mine) && isKeyed(theirs))
    return mergeLists(isKeyed(base) ? base : [], mine, theirs);
  if (!isRecord(mine) || !isRecord(theirs)) return mine;
  const old = isRecord(base) ? base : {};
  return Object.fromEntries(
    [...new Set([...Object.keys(theirs), ...Object.keys(mine)])]
      .map((key) => [key, mergeValues(old[key], mine[key], theirs[key])])
      .filter(([, value]) => value !== undefined),
  );
}
