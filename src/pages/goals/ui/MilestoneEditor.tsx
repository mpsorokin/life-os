import {
  goalParts,
  isGoalActive,
  removeMilestone,
  saveMilestone,
  useEditor,
  type Planner,
} from '@/entities/planner/index.ts';
import { isDay } from '@/shared/lib/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';
import type { MilestoneDraft } from '../model/milestoneDraft.ts';

interface Props {
  draft: MilestoneDraft;
  planner: Planner;
  onClose: () => void;
}

export default function MilestoneEditor({ draft, planner, onClose }: Props) {
  const editor = useEditor(draft, {
    isReady: ({ title, date, goal }) =>
      title.trim() !== '' && isDay(date) && goal !== '',
    save:
      ({ goal, ...value }, id) =>
      (p) =>
        saveMilestone(p, goal, {
          ...value,
          id,
          title: value.title.trim(),
          criterion: value.criterion.trim(),
        }),
    remove: (id) => (p) => removeMilestone(p, draft.goal, id),
    removed: `Milestone “${draft.title}” deleted`,
    onClose,
  });
  const { value: milestone, patch } = editor;
  const goal = planner.goals.find(({ id }) => id === milestone.goal);
  const parts = goal ? goalParts(planner, goal) : [];

  return (
    <Dialog title={draft.id ? 'Milestone' : 'New milestone'} onClose={onClose}>
      <form onSubmit={editor.submit}>
        <label>
          What has to be there
          <input
            data-autofocus={draft.id ? undefined : ''}
            placeholder="For example, a mock interview"
            value={milestone.title}
            onChange={({ target }) => patch({ title: target.value })}
          />
        </label>
        <label>
          Date
          <input
            type="date"
            value={milestone.date}
            onChange={({ target }) => patch({ date: target.value })}
          />
        </label>
        <label>
          How to tell that it is reached
          <input
            value={milestone.criterion}
            onChange={({ target }) => patch({ criterion: target.value })}
          />
        </label>
        {!draft.id && (
          <label>
            Goal
            <select
              value={milestone.goal}
              onChange={({ target }) =>
                patch({ goal: target.value, steps: [] })
              }
            >
              {planner.goals
                .filter((other) => isGoalActive(other) || other === goal)
                .map(({ id, title }) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
            </select>
          </label>
        )}
        {parts.length > 0 && (
          <fieldset>
            <legend>Steps to finish by then, if any</legend>
            {parts.map(({ key, text, of }) => (
              <label key={key} className="form-check">
                <input
                  type="checkbox"
                  checked={milestone.steps.includes(key)}
                  onChange={({ target }) =>
                    patch({
                      steps: target.checked
                        ? [...milestone.steps, key]
                        : milestone.steps.filter((other) => other !== key),
                    })
                  }
                />
                {of ? `${of}: ${text}` : text}
              </label>
            ))}
          </fieldset>
        )}
        <FormActions ready={editor.ready} onRemove={editor.remove} />
      </form>
    </Dialog>
  );
}
