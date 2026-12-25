import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  ColorPicker,
  removeHabit,
  saveHabit,
} from '@/entities/planner/index.ts';
import { uid, useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, FormActions, WeekdayPicker } from '@/shared/ui/index.ts';
import { editedHabit, type HabitDraft } from '../model.ts';

const close = () => editedHabit.set(null);

function HabitForm({ draft }: { draft: HabitDraft }) {
  const [habit, setHabit] = useState(draft);
  const [target, setTarget] = useState(String(draft.target));
  const patch = (change: Partial<HabitDraft>) =>
    setHabit({ ...habit, ...change });

  const name = habit.name.trim();
  const count = Math.min(99, Math.max(1, Math.round(Number(target)) || 1));
  const valid = name !== '' && habit.days.length > 0;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!valid) return;
    const saved = {
      ...habit,
      id: habit.id ?? uid(),
      name,
      target: count,
      unit: count > 1 ? habit.unit?.trim() || null : null,
    };
    changePlanner((planner) => saveHabit(planner, saved));
    close();
  };
  const { id } = draft;
  const remove = id
    ? () => {
        changeWithUndo(
          (planner) => removeHabit(planner, id),
          `Habit “${draft.name}” deleted`,
        );
        close();
      }
    : undefined;

  return (
    <form onSubmit={submit}>
      <label>
        Name
        <input
          autoFocus
          value={habit.name}
          placeholder="For example, stretching"
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <div className="form-pair">
        <label>
          Times a day
          <input
            type="number"
            min="1"
            max="99"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
        </label>
        <label>
          Of what
          <input
            value={habit.unit ?? ''}
            disabled={count < 2}
            placeholder="glasses"
            onChange={(event) => patch({ unit: event.target.value })}
          />
        </label>
      </div>
      <fieldset>
        <legend>Days</legend>
        <WeekdayPicker
          label="Days"
          days={habit.days}
          onChange={(days) => patch({ days })}
        />
      </fieldset>
      <ColorPicker value={habit.color} onChange={(color) => patch({ color })} />
      <FormActions ready={valid} onRemove={remove} />
    </form>
  );
}

export function HabitEditor() {
  const draft = useStoredValue(editedHabit);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Habit' : 'New habit'} onClose={close}>
      <HabitForm draft={draft} />
    </Dialog>
  );
}
