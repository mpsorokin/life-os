import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  ColorPicker,
  removeGoal,
  saveGoal,
  type Goal,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';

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
  const { id } = draft;
  const remove = id
    ? () => {
        changeWithUndo(
          (planner) => removeGoal(planner, id),
          `Goal “${draft.title}” deleted`,
        );
        onClose();
      }
    : undefined;

  return (
    <Dialog title={goal.id ? 'Goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          What I want
          <input
            autoFocus
            value={goal.title}
            placeholder="For example, run 10 km"
            onChange={(event) => patch({ title: event.target.value })}
          />
        </label>
        <label>
          Why
          <input
            value={goal.why}
            onChange={(event) => patch({ why: event.target.value })}
          />
        </label>
        <ColorPicker
          value={goal.color}
          onChange={(color) => patch({ color })}
        />
        <FormActions ready={title !== ''} onRemove={remove} />
      </form>
    </Dialog>
  );
}
