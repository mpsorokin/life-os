import {
  changePlanner,
  changeWithUndo,
  removeFood,
  setFoodGrams,
  type IngredientLog,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import PortionForm from './PortionForm.tsx';

interface Props {
  log: IngredientLog;
  onRemoved: () => void;
  onClose: () => void;
}

// Corrects one portion. It is counted by the label it was written down with.
export default function EditEntry({ log, onRemoved, onClose }: Props) {
  const { id, name, day } = log;
  return (
    <Dialog title="Entry" onClose={onClose}>
      <p className="muted">For {fullDate(day)}</p>
      <PortionForm
        name={name}
        per100={log.per100}
        grams={log.grams}
        onSave={(grams) => {
          changePlanner((p) => setFoodGrams(p, id, grams));
          onClose();
        }}
        onRemove={() => {
          onRemoved();
          changeWithUndo(
            (p) => removeFood(p, id),
            `${name}, ${log.grams} g deleted`,
          );
          onClose();
        }}
      />
    </Dialog>
  );
}
