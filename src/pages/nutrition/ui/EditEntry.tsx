import { useState } from 'react';
import {
  changePlanner,
  changeWithUndo,
  removeFood,
  setFoodGrams,
  setFoodTime,
  type IngredientLog,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import PortionForm from './PortionForm.tsx';
import TimeField from './TimeField.tsx';

interface Props {
  log: IngredientLog;
  onRemoved: () => void;
  onClose: () => void;
}

// Corrects one portion. It is counted by the label it was written down with.
export default function EditEntry({ log, onRemoved, onClose }: Props) {
  const { id, name, day } = log;
  const [time, setTime] = useState(log.time);
  return (
    <Dialog title="Entry" onClose={onClose}>
      <p className="muted">For {fullDate(day)}</p>
      <PortionForm
        name={name}
        per100={log.per100}
        grams={log.grams}
        onSave={(grams) => {
          changePlanner((p) =>
            setFoodTime(setFoodGrams(p, id, grams), id, time),
          );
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
      >
        <TimeField value={time} onChange={setTime} />
      </PortionForm>
    </Dialog>
  );
}
