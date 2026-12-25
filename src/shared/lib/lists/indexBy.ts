// Finds the items of a list by a key without going through the list each time. The
// index is made on the first question and lives as long as the list does.
// The list must not change in place: a changed one has to be a new array.
export function indexBy<T>(keyOf: (item: T) => string | null | undefined) {
  const indexes = new WeakMap<readonly T[], Map<string, T[]>>();
  const indexOf = (list: readonly T[]) => {
    const known = indexes.get(list);
    if (known) return known;
    const made = new Map<string, T[]>();
    for (const item of list) {
      const key = keyOf(item);
      if (key === null || key === undefined) continue;
      const items = made.get(key);
      if (items) items.push(item);
      else made.set(key, [item]);
    }
    indexes.set(list, made);
    return made;
  };
  return (list: readonly T[], key: string): readonly T[] =>
    indexOf(list).get(key) ?? [];
}
