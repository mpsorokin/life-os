import { useState, type SubmitEvent } from 'react';
import {
  countedLabel,
  gramsLabel,
  portionsTotal,
  scaled,
  servingOf,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { FormActions } from '@/shared/ui/index.ts';
import { archivedIn, servingText } from '../model/meals.ts';
import ServingsField from './ServingsField.tsx';

interface Props {
  planner: Planner;
  meal: Meal;
  onSave: (servings: number) => void;
}

// How many servings it was, by the recipe as it is now
export default function MealPortion({ planner, meal, onSave }: Props) {
  const [servings, setServings] = useState<number | null>(1);
  const serving = servingOf(planner, meal);
  const archived = archivedIn(planner, meal).map(({ name }) => `“${name}”`);
  const parts = serving && servings !== null ? scaled(serving, servings) : null;
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (parts && servings !== null) onSave(servings);
  };
  return (
    <form className="food-form" onSubmit={submit}>
      <div>
        <p className="food-name">{meal.name}</p>
        <p className="muted">{servingText(planner, meal)}</p>
        {archived.length > 0 && (
          <p className="food-warning">
            In the archive: {archived.join(', ')}. The meal still counts{' '}
            {archived.length > 1 ? 'them by their labels' : 'it by its label'}.
          </p>
        )}
      </div>
      <ServingsField
        isFirst
        label="Servings"
        value={servings}
        onChange={setServings}
      />
      <output className="food-preview">
        {parts ? (
          <>
            <span>{countedLabel(portionsTotal(parts))}</span>
            <small>
              {parts
                .map(({ name, grams }) => `${name} ${gramsLabel(grams)}`)
                .join(', ')}
            </small>
          </>
        ) : (
          serving && 'Enter the servings to see what they come to.'
        )}
      </output>
      <FormActions ready={parts !== null} />
    </form>
  );
}
