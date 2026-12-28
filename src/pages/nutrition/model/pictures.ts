// Pictures of food that come with the app: ui/images/<name>.webp or .png. A new file is
// found by itself if its name is the id of a base product or meal; the names of any
// other food are listed in OTHER.
import {
  BASE_MEALS,
  BASE_PRODUCTS,
  nameKey,
  type FoodLog,
} from '@/entities/planner/index.ts';

const files = import.meta.glob<string>('../ui/images/*.{webp,png}', {
  eager: true,
  import: 'default',
});
const pictures = new Map(
  Object.entries(files).map(([path, src]) => [
    path.replace(/^.*\/|\.\w+$/g, ''),
    src,
  ]),
);

export type FoodKind = 'ingredient' | 'meal';

// By the id and by the name: the user's own product may stand in for a base one.
const known = (list: readonly { id: string; name: string }[]) =>
  new Map(
    list.flatMap(({ id, name }) => [
      [id, id],
      [nameKey(name), id],
    ]),
  );
const BASE: Record<FoodKind, Map<string, string>> = {
  ingredient: known(BASE_PRODUCTS),
  meal: known(BASE_MEALS),
};
const OTHER = new Map([
  ['greek yogurt', 'greek-yogurt'],
  ['yogurt', 'greek-yogurt'],
  ['греческий йогурт', 'greek-yogurt'],
  ['йогурт', 'greek-yogurt'],
  ['banana', 'banana'],
  ['банан', 'banana'],
  ['banana yogurt bowl', 'banana-yogurt-bowl'],
]);

// Undefined: there is none, and a picture of other food never takes its place.
export function pictureOf(
  kind: FoodKind,
  id: string | undefined,
  name: string,
): string | undefined {
  const base = BASE[kind];
  const key = nameKey(name);
  const picture = base.get(id ?? '') ?? base.get(key) ?? OTHER.get(key);
  return picture && pictures.get(picture);
}

const PICTURES = 3;

// The first entries that have a picture, each picture once. What is inside a meal is
// not shown again. Of three, a meal takes the middle, which is the largest.
export function picturesOf(logs: readonly FoodLog[]): string[] {
  const found = new Map<string, FoodLog['kind']>();
  for (const log of logs) {
    const id = log.kind === 'meal' ? log.mealId : log.ingredientId;
    const src = pictureOf(log.kind, id, log.name);
    if (src && !found.has(src)) found.set(src, log.kind);
  }
  const shown = [...found].slice(0, PICTURES);
  const middle = shown.find(([, kind]) => kind === 'meal') ?? shown[1];
  const [left, right] = shown.filter((one) => one !== middle);
  return (left && middle && right ? [left, middle, right] : shown).map(
    ([src]) => src,
  );
}
