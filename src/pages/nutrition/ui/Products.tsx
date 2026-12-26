import {
  ingredientsOf,
  per100Label,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import Catalogue from './Catalogue.tsx';

interface Props {
  planner: Planner;
  onEdit: (product: Ingredient) => void;
}

export default function Products({ planner, onEdit }: Props) {
  if (planner.ingredients.length === 0) return null;
  return (
    <Catalogue
      title="Products"
      one="product"
      items={ingredientsOf(planner)}
      archived={ingredientsOf(planner, true)}
      textOf={({ per100 }) => per100Label(per100)}
      onEdit={onEdit}
    />
  );
}
