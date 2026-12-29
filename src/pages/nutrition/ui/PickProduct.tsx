import {
  findIngredients,
  ingredientNamed,
  ingredientsOf,
  nameKey,
  per100Label,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import PickFood from './PickFood.tsx';

interface Props {
  planner: Planner;
  query: string;
  onQuery: (query: string) => void;
  onPick: (product: Ingredient) => void;
  onCreate: (name: string) => void;
}

export default function PickProduct({ planner, ...props }: Props) {
  const { query } = props;
  return (
    <PickFood
      {...props}
      one="product"
      found={findIngredients(planner, query)}
      noteOf={({ per100 }) => ({ lines: [per100Label(per100)] })}
      isTaken={ingredientNamed(planner, query) !== undefined}
      isArchived={ingredientsOf(planner, true).some(
        ({ name }) => nameKey(name) === nameKey(query),
      )}
    />
  );
}
