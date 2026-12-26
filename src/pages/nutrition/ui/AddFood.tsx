import { useState } from 'react';
import {
  changePlanner,
  changeWithUndo,
  findIngredient,
  findMeal,
  logFood,
  logMeal,
  saveIngredient,
  saveMeal,
  servingsLabel,
  type Ingredient,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate, uid } from '@/shared/lib/index.ts';
import { Dialog, Segment } from '@/shared/ui/index.ts';
import BackButton from './BackButton.tsx';
import MealForm from './MealForm.tsx';
import MealPortion from './MealPortion.tsx';
import PickMeal from './PickMeal.tsx';
import PickProduct from './PickProduct.tsx';
import PortionForm from './PortionForm.tsx';
import ProductForm from './ProductForm.tsx';

type Step =
  | { kind: 'pick' }
  | { kind: 'create'; name: string }
  | { kind: 'portion'; product: Ingredient }
  | { kind: 'createMeal'; name: string }
  | { kind: 'servings'; meal: Meal };

const TITLES: Record<Step['kind'], string> = {
  pick: 'Add food',
  create: 'New product',
  portion: 'How much',
  createMeal: 'New meal',
  servings: 'Add from recipe',
};
const KINDS = [
  ['products', 'Products'],
  ['meals', 'Meals'],
] as const;

interface Props {
  planner: Planner;
  day: string; // stays the same if midnight comes meanwhile
  onClose: () => void;
}

// One dialog with three steps: find a product or a meal, make it if it is not there, say
// how much
export default function AddFood({ planner, day, onClose }: Props) {
  const [id] = useState(uid); // of the entry: sent twice, it is one
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'products' | 'meals'>('products');
  const [step, setStep] = useState<Step>({ kind: 'pick' });
  const goBack = () => setStep({ kind: 'pick' });

  const save = (product: Ingredient, grams: number) => {
    changeWithUndo(
      (p) => logFood(p, { id, day, grams }, product),
      `${product.name}, ${grams} g added`,
    );
    onClose();
  };
  const saveServings = (meal: Meal, servings: number) => {
    changeWithUndo(
      (p) => logMeal(p, { id, day, servings }, meal),
      `${meal.name}, ${servingsLabel(servings)} added`,
    );
    onClose();
  };
  const product =
    step.kind === 'portion' &&
    (findIngredient(planner, step.product.id) ?? step.product);
  const meal =
    step.kind === 'servings' && (findMeal(planner, step.meal.id) ?? step.meal);
  return (
    <Dialog title={TITLES[step.kind]} onClose={onClose}>
      <div className="food-steps">
        <p className="muted">For {fullDate(day)}</p>
        {(step.kind === 'create' || step.kind === 'portion') && (
          <BackButton onClick={goBack}>Back to products</BackButton>
        )}
        {step.kind === 'servings' && (
          <BackButton onClick={goBack}>Back to meals</BackButton>
        )}
        {step.kind === 'pick' && (
          <>
            <Segment
              label="What to add"
              options={KINDS}
              value={kind}
              onChange={setKind}
            />
            {kind === 'products' ? (
              <PickProduct
                planner={planner}
                query={query}
                onQuery={setQuery}
                onPick={(picked) =>
                  setStep({ kind: 'portion', product: picked })
                }
                onCreate={(name) => setStep({ kind: 'create', name })}
              />
            ) : (
              <PickMeal
                planner={planner}
                query={query}
                onQuery={setQuery}
                onPick={(picked) => setStep({ kind: 'servings', meal: picked })}
                onCreate={(name) => setStep({ kind: 'createMeal', name })}
              />
            )}
          </>
        )}
        {step.kind === 'create' && (
          <ProductForm
            planner={planner}
            name={step.name}
            submit="Save product"
            onSave={(made) => {
              changePlanner((p) => saveIngredient(p, made));
              setStep({ kind: 'portion', product: made });
            }}
          />
        )}
        {product && (
          <PortionForm
            name={product.name}
            per100={product.per100}
            grams={null}
            onSave={(grams) => save(product, grams)}
          />
        )}
        {step.kind === 'createMeal' && (
          <MealForm
            planner={planner}
            name={step.name}
            submit="Save meal"
            onBack={goBack}
            onSave={(made) => {
              changePlanner((p) => saveMeal(p, made));
              setStep({ kind: 'servings', meal: made });
            }}
          />
        )}
        {meal && (
          <MealPortion
            planner={planner}
            meal={meal}
            onSave={(servings) => saveServings(meal, servings)}
          />
        )}
      </div>
    </Dialog>
  );
}
