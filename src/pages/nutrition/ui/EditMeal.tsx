import {
  archiveMeal,
  changePlanner,
  changeWithUndo,
  findMeal,
  saveMeal,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import MealForm from './MealForm.tsx';

interface Props {
  planner: Planner;
  meal: Meal | null; // null: a new one
  onMoved: () => void; // to the archive or back
  onClose: () => void;
}

export default function EditMeal({ planner, meal, onMoved, onClose }: Props) {
  return (
    <Dialog title={meal ? 'Edit recipe' : 'New meal'} onClose={onClose}>
      <div className="food-steps">
        <p className="muted">
          {meal
            ? 'A change counts for new entries only. What is in the journal keeps what was in it.'
            : 'A few products with their masses, added to a day as one entry.'}
        </p>
        <MealForm
          planner={planner}
          meal={meal ?? undefined}
          submit={meal ? 'Save' : 'Save meal'}
          onSave={(changed) => {
            changePlanner((p) =>
              saveMeal(p, { ...findMeal(p, changed.id), ...changed }),
            );
            onClose();
          }}
        >
          {meal && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                onMoved();
                changeWithUndo(
                  (p) => archiveMeal(p, meal.id, !meal.archived),
                  meal.archived
                    ? `“${meal.name}” is back in the meals`
                    : `“${meal.name}” moved to the archive`,
                );
                onClose();
              }}
            >
              {meal.archived ? 'Bring back' : 'Archive'}
            </button>
          )}
        </MealForm>
      </div>
    </Dialog>
  );
}
