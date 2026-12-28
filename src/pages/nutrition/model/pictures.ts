// Pictures of food that come with the app: ui/images/<name>.webp or .png. A new file is
// found by itself if its name is the id of a base product or meal; the names of any
// other food are listed in OTHER.
import {
  BASE_MEALS,
  BASE_PRODUCTS,
  nameKey,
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
