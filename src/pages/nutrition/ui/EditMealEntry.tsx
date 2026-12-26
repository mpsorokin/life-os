import { useState, type SubmitEvent } from 'react';
import {
  changeMealLog,
  changePlanner,
  changeWithUndo,
  countedLabel,
  gramsLabel,
  portionLabel,
  portionsTotal,
  removeFood,
  scaled,
  servingsLabel,
  setFoodTime,
  type FoodPart,
  type MealLog,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';
import {
  areWhole,
  withGrams,
  withoutPart,
  withPart,
  type Typed,
} from '../model/meals.ts';
import ChooseProduct from './ChooseProduct.tsx';
import PartsFields from './PartsFields.tsx';
import ServingsField from './ServingsField.tsx';
import TimeField from './TimeField.tsx';

interface Props {
  planner: Planner;
  log: MealLog;
  onRemoved: () => void;
  onClose: () => void;
}

// Corrects what was in one meal. The recipe and the other entries stay.
export default function EditMealEntry(props: Props) {
  const { log, onClose } = props;
  const { id, name, day } = log;
  const [servings, setServings] = useState<number | null>(log.servings);
  const [parts, setParts] = useState<(Omit<FoodPart, 'grams'> & Typed)[]>(
    log.parts,
  );
  const [time, setTime] = useState(log.time);
  const [isChoosing, setChoosing] = useState(false);
  // The product that was just chosen; empty: none, but the list was open
  const [added, setAdded] = useState<string | null>(null);
  const isWhole = areWhole(parts) && servings !== null;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!areWhole(parts) || servings === null) return;
    changePlanner((p) =>
      setFoodTime(changeMealLog(p, id, { servings, parts }), id, time),
    );
    onClose();
  };
  return (
    <Dialog title="Edit this entry" onClose={onClose}>
      <div className="food-steps">
        <p className="muted">
          For {fullDate(day)}. Only this entry changes, the recipe stays as it
          is.
        </p>
        {isChoosing ? (
          <ChooseProduct
            planner={props.planner}
            onBack={() => {
              setAdded('');
              setChoosing(false);
            }}
            onPick={({ id: ingredientId, name: product, per100 }) => {
              const part = { ingredientId, name: product, per100, grams: null };
              setParts(withPart(parts, part));
              setAdded(ingredientId);
              setChoosing(false);
            }}
          />
        ) : (
          <form className="food-form" onSubmit={submit}>
            <p className="food-name">{name}</p>
            <ServingsField
              isFirst={added === null}
              label="Servings"
              value={servings}
              onChange={setServings}
            />
            <TimeField value={time} onChange={setTime} />
            <PartsFields
              legend="Mass in one serving, g"
              rows={parts.map((part) => ({
                id: part.ingredientId,
                name: part.name,
                grams: part.grams,
                note:
                  servings !== null && servings !== 1 && part.grams !== null
                    ? `${gramsLabel(part.grams * servings)} in ${servingsLabel(servings)}`
                    : undefined,
              }))}
              added={added}
              isAddFirst={added === ''}
              onGrams={(part, grams) => setParts(withGrams(parts, part, grams))}
              onRemove={(part) => setParts(withoutPart(parts, part))}
              onAdd={() => setChoosing(true)}
            />
            <output className="food-preview">
              {areWhole(parts) && servings !== null
                ? `${servingsLabel(servings)}: ${countedLabel(portionsTotal(scaled(parts, servings)))}`
                : 'Enter the servings and every mass to see what it comes to.'}
            </output>
            <FormActions
              ready={isWhole}
              onRemove={() => {
                props.onRemoved();
                changeWithUndo(
                  (p) => removeFood(p, id),
                  `${name}, ${portionLabel(log)} deleted`,
                );
                onClose();
              }}
            />
          </form>
        )}
      </div>
    </Dialog>
  );
}
