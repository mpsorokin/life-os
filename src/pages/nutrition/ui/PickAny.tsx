import {
  findFood,
  ingredientNamed,
  ingredientsOf,
  mealNamed,
  mealsOf,
  nameKey,
  type FoodChoice,
  type Planner,
} from '@/entities/planner/index.ts';
import { foundLines } from '../model/meals.ts';
import PickFood from './PickFood.tsx';

interface Props {
  planner: Planner;
  query: string;
  picked: string | null;
  onQuery: (query: string) => void;
  onPick: (food: FoodChoice) => void;
  onCreate: (name: string) => void;
  onCreateMeal: (name: string) => void;
}

// Products and meals in one list. The two may have the same name, so each says what it
// is and what its calories are of.
export default function PickAny({ planner, ...props }: Props) {
  const { query } = props;
  const isArchived = [
    ...ingredientsOf(planner, true),
    ...mealsOf(planner, true),
  ].some(({ name }) => nameKey(name) === nameKey(query));
  return (
    <PickFood
      {...props}
      one="food"
      found={findFood(planner, query)}
      noteOf={(food) => ({
        kind: food.kind === 'meal' ? 'Recipe' : 'Product',
        lines: foundLines(planner, food),
      })}
      isTaken={ingredientNamed(planner, query) !== undefined}
      isMealTaken={mealNamed(planner, query) !== undefined}
      isArchived={isArchived}
    />
  );
}
