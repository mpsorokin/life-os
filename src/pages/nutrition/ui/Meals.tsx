import { mealsOf, type Meal, type Planner } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { servingText } from '../model/meals.ts';
import Catalogue from './Catalogue.tsx';

interface Props {
  planner: Planner;
  onEdit: (meal: Meal | null) => void; // null: a new one
}

export default function Meals({ planner, onEdit }: Props) {
  return (
    <Catalogue
      title="Meals"
      one="meal"
      items={mealsOf(planner)}
      archived={mealsOf(planner, true)}
      textOf={(meal) => servingText(planner, meal)}
      onEdit={onEdit}
    >
      {planner.meals.length === 0 && (
        <p className="muted">
          A few products eaten together, such as a breakfast, can be kept as a
          recipe and added as one entry.
        </p>
      )}
      <button type="button" className="add" onClick={() => onEdit(null)}>
        <Icon name="plus" />
        New meal
      </button>
    </Catalogue>
  );
}
