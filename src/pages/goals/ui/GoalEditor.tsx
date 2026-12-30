import {
  ColorPicker,
  countGoal,
  CourseHint,
  isCourse,
  percentOf,
  progressOf,
  removeGoal,
  saveGoal,
  useEditor,
  usePlanner,
  type Draft,
  type Goal,
} from '@/entities/planner/index.ts';
import { profileStore } from '@/entities/account/index.ts';
import { isDay, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { Check, Dialog, Fold, FormActions } from '@/shared/ui/index.ts';
import { countsLabel, progressLabel } from '../model/labels.ts';
import { isProgressReady, tidied } from '../model/progressDraft.ts';
import ProgressFields from './ProgressFields.tsx';
import SkillPicker from './SkillPicker.tsx';

export type GoalDraft = Draft<Goal>;

interface Props {
  draft: GoalDraft;
  onClose: () => void;
  onSaved?: (id: string) => void;
}

export default function GoalEditor({ draft, onClose, onSaved }: Props) {
  const today = useToday();
  const planner = usePlanner(today);
  const { units } = useStoredValue(profileStore);
  const editor = useEditor(draft, {
    isReady: ({ title, due, progress }) =>
      title.trim() !== '' &&
      (due === undefined || isDay(due)) &&
      isProgressReady(progress, planner),
    save: (value, id) => (p) => saveGoal(p, tidied({ ...value, id }, p)),
    remove: (id) => (p) => removeGoal(p, id),
    removed: `Goal “${draft.title}” deleted`,
    onSaved,
    onClose,
  });
  const { value: goal, patch } = editor;
  const projects = planner.projects.filter(
    ({ id, archived }) => !archived || goal.projects?.includes(id),
  );
  const chosen = goal.projects ?? [];
  // What it would come to with the choices of the form
  const asked = isProgressReady(goal.progress, planner)
    ? tidied({ ...goal, id: goal.id ?? '' }, planner)
    : null;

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
        <label>
          Target date, or the whole of {goal.year}
          <input
            type="date"
            value={goal.due ?? ''}
            onChange={(event) =>
              patch({ due: event.target.value || undefined })
            }
          />
        </label>
        <ProgressFields
          progress={progressOf({ ...goal, id: goal.id ?? '' })}
          due={goal.due}
          planner={planner}
          today={today}
          onChange={(progress) => patch({ progress })}
        />
        <p className="box goal-result-now" role="status">
          {asked ? (
            <>
              <b>
                With this it would be{' '}
                {percentOf(countGoal(planner, asked).share)}% now.
              </b>{' '}
              {progressLabel(planner, asked, units)}.{' '}
              {countsLabel(planner, progressOf(asked))}
            </>
          ) : (
            'Fill in the fields above to see how far it would be now.'
          )}
        </p>
        <SkillPicker
          planner={planner}
          chosen={goal.skills ?? []}
          onChange={(skills) => patch({ skills })}
        />
        {projects.length > 0 && (
          <Fold
            title={`Related projects: ${chosen.length || 'none'}`}
            className="goal-links"
          >
            {() =>
              projects.map(({ id, name }) => (
                <Check
                  key={id}
                  checked={chosen.includes(id)}
                  onChange={(on) =>
                    patch({
                      projects: on
                        ? [...chosen, id]
                        : chosen.filter((other) => other !== id),
                    })
                  }
                >
                  {name}
                </Check>
              ))
            }
          </Fold>
        )}
        <ColorPicker
          value={goal.color}
          onChange={(color) => patch({ color })}
        />
        {isCourse(goal.id) && <CourseHint />}
        <FormActions
          ready={editor.ready}
          isSaved={goal.id !== undefined}
          onRemove={isCourse(goal.id) ? undefined : editor.remove}
        />
      </form>
    </Dialog>
  );
}
