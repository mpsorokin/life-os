import { useId, useState, type ReactNode, type SubmitEvent } from 'react';
import {
  ingredientNamed,
  tidyName,
  type Ingredient,
  type Nutrients,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { NumberInput } from '@/shared/ui/index.ts';
import { parseAmount } from '../model/amounts.ts';

const FIELDS: [name: keyof Nutrients, label: string][] = [
  ['kcal', 'Calories, kcal'],
  ['protein', 'Protein, g'],
  ['fat', 'Fat, g'],
  ['carbs', 'Carbs, g'],
];
const EMPTY = { kcal: null, protein: null, fat: null, carbs: null };

const isWhole = (values: {
  [K in keyof Nutrients]: number | null;
}): values is Nutrients => FIELDS.every(([name]) => values[name] !== null);

interface Props {
  planner: Planner;
  id?: string; // not there: a new product
  name: string;
  per100?: Nutrients;
  submit: string; // what the main button says
  children?: ReactNode; // other buttons
  onSave: (product: Omit<Ingredient, 'archived'>) => void;
}

// A product and its label. A zero is a value, an empty field is not.
export default function ProductForm(props: Props) {
  const hintId = useId();
  const [id] = useState(() => props.id ?? uid()); // sent twice, it is one product
  const [name, setName] = useState(props.name);
  const [values, setValues] = useState<{
    [K in keyof Nutrients]: number | null;
  }>(props.per100 ?? EMPTY);
  const isTaken = ingredientNamed(props.planner, name, id) !== undefined;
  const isReady = tidyName(name) !== '' && !isTaken && isWhole(values);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (isReady) props.onSave({ id, name: tidyName(name), per100: values });
  };
  // With a name from the search the label comes next.
  const isNamed = props.id === undefined && props.name !== '';
  return (
    <form className="food-form" onSubmit={submit}>
      <label>
        Name
        <input
          autoFocus={!isNamed}
          data-autofocus={isNamed ? undefined : ''}
          autoComplete="off"
          value={name}
          aria-invalid={isTaken || undefined}
          aria-describedby={isTaken ? hintId : undefined}
          onChange={(event) => setName(event.target.value)}
        />
        {isTaken && (
          <small id={hintId} className="field-hint" role="alert">
            There is a product with this name already.
          </small>
        )}
      </label>
      <fieldset>
        <legend>On the label, per 100 g</legend>
        <div className="form-pair">
          {FIELDS.map(([field, label]) => (
            <label key={field}>
              {label}
              <NumberInput
                isFirst={isNamed && field === 'kcal'}
                className="field"
                label={label}
                placeholder=""
                inputMode="decimal"
                hint="A number, zero or more."
                value={values[field]}
                parse={parseAmount}
                format={String}
                onChange={(value) => setValues({ ...values, [field]: value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={!isReady}>
          {props.submit}
        </button>
        {props.children}
      </div>
    </form>
  );
}
