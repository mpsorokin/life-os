import {
  findMeals,
  mealNamed,
  mealsOf,
  nameKey,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { servingText } from '../model/meals.ts';
import PickFood from './PickFood.tsx';

interface Props {
  planner: Planner;
  query: string;
  onQuery: (query: string) => void;
  onPick: (meal: Meal) => void;
  onCreate: (name: string) => void;
}

export default function PickMeal({ planner, ...props }: Props) {
  const { query } = props;
  return (
    <PickFood
      {...props}
      one="meal"
      found={findMeals(planner, query)}
      textOf={(meal) => servingText(planner, meal)}
      isTaken={mealNamed(planner, query) !== undefined}
      isArchived={mealsOf(planner, true).some(
        ({ name }) => nameKey(name) === nameKey(query),
      )}
    />
  );
}
