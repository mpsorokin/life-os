import {
  findFood,
  ingredientNamed,
  ingredientsOf,
  mealNamed,
  mealsOf,
  nameKey,
  per100Label,
  type FoodChoice,
  type Planner,
} from '@/entities/planner/index.ts';
import { servingText } from '../model/meals.ts';
import PickFood from './PickFood.tsx';

interface Props {
  planner: Planner;
  query: string;
  onQuery: (query: string) => void;
  onPick: (food: FoodChoice) => void;
  onCreate: (name: string) => void;
  onCreateMeal: (name: string) => void;
}

// Products and meals in one list. The line under a name says which of them it is.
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
      textOf={(food) =>
        food.kind === 'meal'
          ? servingText(planner, food.meal)
          : per100Label(food.ingredient.per100)
      }
      isTaken={ingredientNamed(planner, query) !== undefined}
      isMealTaken={mealNamed(planner, query) !== undefined}
      isArchived={isArchived}
    />
  );
}
