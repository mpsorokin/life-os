import { useState } from 'react';
import { notificationStore } from '@/entities/account/index.ts';
import {
  ColorPicker,
  removeHabit,
  saveHabit,
  useEditor,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, FormActions, WeekdayPicker } from '@/shared/ui/index.ts';
import { editedHabit, type HabitDraft } from '../model.ts';

const close = () => editedHabit.set(null);

function HabitForm({ draft }: { draft: HabitDraft }) {
  const reminders = useStoredValue(notificationStore);
  const [target, setTarget] = useState(String(draft.target));
  const count = Math.min(99, Math.max(1, Math.round(Number(target)) || 1));
  const editor = useEditor(draft, {
    isReady: ({ name, days }) => name.trim() !== '' && days.length > 0,
    save: (value, id) => (planner) =>
      saveHabit(planner, {
        ...value,
        id,
        name: value.name.trim(),
        target: count,
        unit: count > 1 ? value.unit?.trim() || null : null,
      }),
    remove: (id) => (planner) => removeHabit(planner, id),
    removed: `Habit “${draft.name}” deleted`,
    onClose: close,
  });
  const { value: habit, patch } = editor;

  return (
    <form onSubmit={editor.submit}>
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
      <label>
        Remind at, if not done yet
        <input
          type="time"
          value={habit.remind ?? ''}
          onChange={(event) =>
            patch({ remind: event.target.value || undefined })
          }
        />
      </label>
      {habit.remind && !reminders.on && (
        <p className="muted">Reminders are off now: Settings, Notifications.</p>
      )}
      {habit.remind && reminders.on && !reminders.habits && (
        <p className="muted">
          Reminders of habits are off now: Settings, Notifications.
        </p>
      )}
      <ColorPicker value={habit.color} onChange={(color) => patch({ color })} />
      <FormActions ready={editor.ready} onRemove={editor.remove} />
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
