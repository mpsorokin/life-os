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
import { clockOf, fullDate, planDay, uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import BackButton from './BackButton.tsx';
import MealForm from './MealForm.tsx';
import MealPortion from './MealPortion.tsx';
import PickAny from './PickAny.tsx';
import PortionForm from './PortionForm.tsx';
import ProductForm from './ProductForm.tsx';

export type Step =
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

// The row of the list that a step was opened from
const rowOf = (step: Step) =>
  step.kind === 'portion'
    ? `ingredient:${step.product.id}`
    : step.kind === 'servings'
      ? `meal:${step.meal.id}`
      : null;

// Food of today is written down about when it is eaten. For an earlier day nobody knows.
function timeFor(day: string) {
  const now = Date.now();
  return planDay(now) === day ? clockOf(now) : undefined;
}

interface Props {
  planner: Planner;
  day: string; // stays the same if midnight comes meanwhile
  start?: Step; // from the catalogue: what is chosen there already
  onClose: () => void;
}

// One dialog with three steps: find a product or a meal, make it if it is not there, say
// how much
export default function AddFood({ planner, day, start, onClose }: Props) {
  const [id] = useState(uid); // of the entry: sent twice, it is one
  const [query, setQuery] = useState('');
  const [step, setStep] = useState<Step>(start ?? { kind: 'pick' });
  const [picked, setPicked] = useState<string | null>(null);
  const goBack = () => {
    setPicked(rowOf(step));
    setStep({ kind: 'pick' });
  };

  const save = (product: Ingredient, grams: number) => {
    const time = timeFor(day);
    changeWithUndo(
      (p) => logFood(p, { id, day, time, grams }, product),
      `${product.name}, ${grams} g added`,
    );
    onClose();
  };
  const saveServings = (meal: Meal, servings: number) => {
    const time = timeFor(day);
    changeWithUndo(
      (p) => logMeal(p, { id, day, time, servings }, meal),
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
          <BackButton onClick={goBack}>Back to the list</BackButton>
        )}
        {step.kind === 'servings' && (
          <BackButton onClick={goBack}>Back to the list</BackButton>
        )}
        {step.kind === 'pick' && (
          <PickAny
            planner={planner}
            query={query}
            picked={picked}
            onQuery={setQuery}
            onPick={(food) =>
              setStep(
                food.kind === 'meal'
                  ? { kind: 'servings', meal: food.meal }
                  : { kind: 'portion', product: food.ingredient },
              )
            }
            onCreate={(name) => setStep({ kind: 'create', name })}
            onCreateMeal={(name) => setStep({ kind: 'createMeal', name })}
          />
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
