import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  COLORS,
  removeGoal,
  saveGoal,
  type Goal,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

// A goal without an id is not saved yet.
export type GoalDraft = Omit<Goal, 'id'> & { id?: string };

interface Props {
  draft: GoalDraft;
  onClose: () => void;
}

export default function GoalEditor({ draft, onClose }: Props) {
  const [goal, setGoal] = useState(draft);
  const patch = (change: Partial<GoalDraft>) => setGoal({ ...goal, ...change });
  const title = goal.title.trim();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!title) return;
    const saved = {
      ...goal,
      title,
      why: goal.why.trim(),
      id: goal.id ?? uid(),
    };
    changePlanner((planner) => saveGoal(planner, saved));
    onClose();
  };
  const remove = (id: string) => {
    changeWithUndo((p) => removeGoal(p, id), `Цель «${draft.title}» удалена`);
    onClose();
  };

  return (
    <Dialog title={goal.id ? 'Цель' : 'Новая цель'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Чего хочу
          <input
            autoFocus
            value={goal.title}
            placeholder="Например, пробежать 10 км"
            onChange={(event) => patch({ title: event.target.value })}
          />
        </label>
        <label>
          Зачем
          <input
            value={goal.why}
            onChange={(event) => patch({ why: event.target.value })}
          />
        </label>
        <fieldset>
          <legend>Цвет</legend>
          <div className="accents">
            {COLORS.map(([label, value]) => (
              <button
                type="button"
                key={value}
                aria-label={label}
                aria-pressed={goal.color === value}
                onClick={() => patch({ color: value })}
              >
                <i style={{ background: value }} />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!title}>
            {goal.id ? 'Сохранить' : 'Добавить'}
          </button>
          {goal.id && (
            <button
              type="button"
              className="btn soft"
              onClick={() => goal.id && remove(goal.id)}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
