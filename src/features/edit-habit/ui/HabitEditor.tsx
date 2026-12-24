import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  removeHabit,
  saveHabit,
} from '@/entities/planner/index.ts';
import { uid, useStoredValue, WEEKDAY_LABELS } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { editedHabit, HABIT_COLORS, type HabitDraft } from '../model.ts';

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
  const remove = (id: string) => {
    changeWithUndo(
      (p) => removeHabit(p, id),
      `Привычка «${draft.name}» удалена`,
    );
    close();
  };
  const toggleDay = (day: number) =>
    patch({
      days: habit.days.includes(day)
        ? habit.days.filter((d) => d !== day)
        : [...habit.days, day].sort((a, b) => a - b),
    });

  return (
    <form onSubmit={submit}>
      <label>
        Название
        <input
          autoFocus
          value={habit.name}
          placeholder="Например, растяжка"
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <div className="form-pair">
        <label>
          Сколько раз в день
          <input
            type="number"
            min="1"
            max="99"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
        </label>
        <label>
          Чего
          <input
            value={habit.unit ?? ''}
            disabled={count < 2}
            placeholder="стаканов"
            onChange={(event) => patch({ unit: event.target.value })}
          />
        </label>
      </div>
      <fieldset>
        <legend>Дни</legend>
        <div className="weekday-picker">
          {WEEKDAY_LABELS.map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={habit.days.includes(i + 1)}
              onClick={() => toggleDay(i + 1)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Цвет</legend>
        <div className="accents">
          {HABIT_COLORS.map(([label, value]) => (
            <button
              type="button"
              key={value}
              aria-label={label}
              aria-pressed={habit.color === value}
              onClick={() => patch({ color: value })}
            >
              <i style={{ background: value }} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={!valid}>
          {habit.id ? 'Сохранить' : 'Добавить'}
        </button>
        {habit.id && (
          <button
            type="button"
            className="btn soft"
            onClick={() => habit.id && remove(habit.id)}
          >
            Удалить
          </button>
        )}
      </div>
    </form>
  );
}

export function HabitEditor() {
  const draft = useStoredValue(editedHabit);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Привычка' : 'Новая привычка'} onClose={close}>
      <HabitForm draft={draft} />
    </Dialog>
  );
}
