import { useState } from 'react';
import type { Ingredient, Meal, Planner } from '@/entities/planner/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import type { Step } from './AddFood.tsx';
import Meals from './Meals.tsx';
import Products from './Products.tsx';

const SHELVES = [
  ['meals', 'Meals'],
  ['products', 'Products'],
] as const;

interface Props {
  planner: Planner;
  onAdd: (start: Step) => void; // asks how much before anything is written down
  onMeal: (meal: Meal | null) => void; // null: a new one
  onProduct: (product: Ingredient) => void;
}

// The two catalogues in one card, one at a time
export default function FoodShelf({ planner, onAdd, ...props }: Props) {
  const [shelf, setShelf] = useState<'meals' | 'products'>('meals');
  return (
    <section className="card food-shelf" aria-label="Meals and products">
      <Segment
        label="Catalogue"
        options={SHELVES}
        value={shelf}
        onChange={setShelf}
      />
      {shelf === 'meals' ? (
        <Meals planner={planner} onEdit={props.onMeal} />
      ) : (
        <Products
          planner={planner}
          onAdd={(product) => onAdd({ kind: 'portion', product })}
          onEdit={props.onProduct}
          onFood={() => onAdd({ kind: 'pick' })}
        />
      )}
    </section>
  );
}
