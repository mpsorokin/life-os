import {
  ColorPicker,
  removeGoal,
  saveGoal,
  useEditor,
  type Draft,
  type Goal,
} from '@/entities/planner/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';

export type GoalDraft = Draft<Goal>;

interface Props {
  draft: GoalDraft;
  onClose: () => void;
}

export default function GoalEditor({ draft, onClose }: Props) {
  const editor = useEditor(draft, {
    isReady: ({ title }) => title.trim() !== '',
    save: (value, id) => (planner) =>
      saveGoal(planner, {
        ...value,
        id,
        title: value.title.trim(),
        why: value.why.trim(),
      }),
    remove: (id) => (planner) => removeGoal(planner, id),
    removed: `Goal “${draft.title}” deleted`,
    onClose,
  });
  const { value: goal, patch } = editor;

  return (
    <Dialog title={goal.id ? 'Goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={editor.submit}>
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
        <FormActions ready={editor.ready} onRemove={editor.remove} />
      </form>
    </Dialog>
  );
}
