import { useId, useState, type ReactNode, type SubmitEvent } from 'react';
import {
  countedLabel,
  findIngredient,
  mealNamed,
  portionsTotal,
  scaled,
  tidyName,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import {
  areWhole,
  withGrams,
  withoutPart,
  withPart,
  type Typed,
} from '../model/meals.ts';
import BackButton from './BackButton.tsx';
import ChooseProduct from './ChooseProduct.tsx';
import PartsFields from './PartsFields.tsx';
import ServingsField from './ServingsField.tsx';

interface Props {
  planner: Planner;
  meal?: Meal; // not there: a new one
  name?: string; // of a new one, from the search
  submit: string; // what the main button says
  children?: ReactNode; // other buttons
  onSave: (meal: Omit<Meal, 'archived'>) => void;
  onBack?: () => void;
}

// A recipe: what goes into the whole of it, and how many servings that makes
export default function MealForm(props: Props) {
  const { planner, meal } = props;
  const hintId = useId();
  const [id] = useState(() => meal?.id ?? uid()); // sent twice, it is one meal
  const [name, setName] = useState(meal?.name ?? props.name ?? '');
  const [servings, setServings] = useState<number | null>(meal?.servings ?? 1);
  const [items, setItems] = useState<Typed[]>(meal?.items ?? []);
  const [isChoosing, setChoosing] = useState(false);
  // The product that was just chosen; empty: none, but the list was open
  const [added, setAdded] = useState<string | null>(null);

  if (isChoosing)
    return (
      <ChooseProduct
        planner={planner}
        onBack={() => {
          setAdded('');
          setChoosing(false);
        }}
        onPick={(product) => {
          setItems(withPart(items, { ingredientId: product.id, grams: null }));
          setAdded(product.id);
          setChoosing(false);
        }}
      />
    );

  const rows = items.map((item) => ({
    ...item,
    product: findIngredient(planner, item.ingredientId),
  }));
  const isLost = rows.some(({ product }) => !product);
  const isTaken = mealNamed(planner, name, id) !== undefined;
  const isCounted = areWhole(items) && !isLost;
  const portions = rows.flatMap(({ product, grams }) =>
    product && grams !== null ? [{ per100: product.per100, grams }] : [],
  );
  // With a name from the search the products come next.
  const isNamed = !meal && Boolean(props.name);
  const isNameFirst = added === null && !isNamed;
  const isReady =
    tidyName(name) !== '' && !isTaken && isCounted && servings !== null;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (isReady) props.onSave({ id, name: tidyName(name), servings, items });
  };
  return (
    <>
      {props.onBack && (
        <BackButton onClick={props.onBack}>Back to meals</BackButton>
      )}
      <form className="food-form" onSubmit={submit}>
        <label>
          Name
          <input
            autoFocus={isNameFirst}
            data-autofocus={isNameFirst ? '' : undefined}
            autoComplete="off"
            value={name}
            aria-invalid={isTaken || undefined}
            aria-describedby={isTaken ? hintId : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          {isTaken && (
            <small id={hintId} className="field-hint" role="alert">
              There is a meal with this name already.
            </small>
          )}
        </label>
        <ServingsField
          label="Servings in the whole recipe"
          value={servings}
          onChange={setServings}
        />
        <PartsFields
          legend="Mass in the whole recipe, g"
          rows={rows.map(({ ingredientId, grams, product }) => ({
            id: ingredientId,
            grams,
            name: product?.name ?? 'Unknown product',
            note: !product
              ? 'It is not there any more. Take it out to save.'
              : product.archived
                ? 'In the archive. It still counts by its label.'
                : undefined,
          }))}
          added={added}
          isAddFirst={added === null ? isNamed : added === ''}
          onGrams={(part, grams) => setItems(withGrams(items, part, grams))}
          onRemove={(part) => setItems(withoutPart(items, part))}
          onAdd={() => setChoosing(true)}
        />
        <output className="food-preview">
          {isCounted ? (
            <>
              <span>Whole recipe: {countedLabel(portionsTotal(portions))}</span>
              <span>
                {servings === null
                  ? 'Enter the servings to see what one comes to.'
                  : `One serving: ${countedLabel(portionsTotal(scaled(portions, 1 / servings)))}`}
              </span>
            </>
          ) : (
            'Add products and their masses to see what it comes to.'
          )}
        </output>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!isReady}>
            {props.submit}
          </button>
          {props.children}
        </div>
      </form>
    </>
  );
}
