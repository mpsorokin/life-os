import {
  exactLabels,
  ingredientsOf,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { labelLines } from '../model/meals.ts';
import Catalogue from './Catalogue.tsx';

interface Props {
  planner: Planner;
  onAdd: (product: Ingredient) => void;
  onEdit: (product: Ingredient) => void;
  onFood: () => void; // the usual way to add, where a product can be made too
}

export default function Products({ planner, onFood, ...props }: Props) {
  return (
    <Catalogue
      {...props}
      kind="ingredient"
      title="Products"
      one="product"
      items={ingredientsOf(planner)}
      archived={ingredientsOf(planner, true)}
      linesOf={({ per100 }) => labelLines('100 g', exactLabels(per100))}
    >
      <button type="button" className="add" onClick={onFood}>
        <Icon name="plus" />
        Add food
      </button>
    </Catalogue>
  );
}
