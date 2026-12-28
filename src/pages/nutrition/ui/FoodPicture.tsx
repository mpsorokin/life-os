import { Icon } from '@/shared/ui/index.ts';
import { pictureOf, type FoodKind } from '../model/pictures.ts';

interface Props {
  kind: FoodKind;
  id: string | undefined;
  name: string;
}

// Beside the name, so it says nothing by itself. Without a picture an icon tells a
// product and a meal apart.
export default function FoodPicture({ kind, id, name }: Props) {
  const src = pictureOf(kind, id, name);
  return (
    <span
      className="food-picture"
      data-empty={src ? undefined : ''}
      aria-hidden="true"
    >
      {src ? (
        <img src={src} alt="" />
      ) : (
        <Icon name={kind === 'meal' ? 'utensils' : 'apple'} />
      )}
    </span>
  );
}
