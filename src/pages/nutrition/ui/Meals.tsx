import { mealsOf, type Meal, type Planner } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { servingLines } from '../model/meals.ts';
import Catalogue from './Catalogue.tsx';

interface Props {
  planner: Planner;
  onEdit: (meal: Meal | null) => void; // null: a new one
}

export default function Meals({ planner, onEdit }: Props) {
  return (
    <Catalogue
      kind="meal"
      title="Meals"
      one="meal"
      items={mealsOf(planner)}
      archived={mealsOf(planner, true)}
      linesOf={(meal) => servingLines(planner, meal)}
      onEdit={onEdit}
    >
      <button type="button" className="add" onClick={() => onEdit(null)}>
        <Icon name="plus" />
        New meal
      </button>
    </Catalogue>
  );
}
