import { profileStore, type WeightUnit } from '@/entities/account/index.ts';
import {
  archiveWorkoutTemplate,
  copyWorkoutTemplate,
  exerciseName,
  findExercise,
  hasTarget,
  removeWorkoutTemplate,
  WORKOUT_CATEGORIES,
  type Planner,
  type WorkoutTemplate,
  type WorkoutTemplateItem,
} from '@/entities/planner/index.ts';
import { setLabel } from '@/features/pick-exercise/index.ts';
import { counted, fullDate, useStoredValue } from '@/shared/lib/index.ts';
import { TemplateActions } from '@/widgets/template-actions/index.ts';

const SHOWN = 4;

// “3 sets”, “3 sets of 8 × 40 kg” or “8 × 40 kg / 8 × 45 kg”
function setsOf({ sets }: WorkoutTemplateItem, units: WeightUnit): string {
  const count = counted(sets.length, 'set');
  if (!sets.some(hasTarget)) return count;
  const labels = sets.map((set) => setLabel(set, units));
  return new Set(labels).size === 1
    ? `${count} of ${labels[0]}`
    : labels.join(' / ');
}

interface Props {
  planner: Planner;
  template: WorkoutTemplate;
  last: string | undefined; // the day it was used
  onStart?: () => void; // nothing while a workout is unfinished
  onPlan: () => void;
  onEdit: () => void;
}

export default function TemplateCard(props: Props) {
  const { planner, template, last } = props;
  const { id, name, category, items, archived } = template;
  const { units } = useStoredValue(profileStore);
  const about = [
    category && WORKOUT_CATEGORIES[category],
    `${counted(items.length, 'exercise')}, ${counted(items.flatMap(({ sets }) => sets).length, 'set')}`,
    last && `Last on ${fullDate(last)}`,
  ];

  return (
    <li className="card tile">
      <div>
        <h3>{name}</h3>
        <p className="muted">{about.filter(Boolean).join('. ')}</p>
      </div>
      <ul>
        {items.slice(0, SHOWN).map((item) => (
          <li key={item.id}>
            {exerciseName(planner, item)}
            <small>
              {setsOf(item, units)}
              {findExercise(planner, item.exerciseId)?.archived &&
                ', archived exercise'}
            </small>
          </li>
        ))}
        {items.length > SHOWN && (
          <li className="muted">and {items.length - SHOWN} more</li>
        )}
      </ul>
      <div className="form-actions tile-foot">
        <TemplateActions
          id={id}
          name={name}
          archived={archived}
          main={
            <>
              {props.onStart && (
                <button
                  type="button"
                  className="btn"
                  aria-label={`Start: ${name}`}
                  onClick={props.onStart}
                >
                  Start
                </button>
              )}
              <button
                type="button"
                className="btn soft"
                aria-label={`Plan: ${name}`}
                onClick={props.onPlan}
              >
                Plan
              </button>
            </>
          }
          onEdit={props.onEdit}
          archive={archiveWorkoutTemplate}
          copy={copyWorkoutTemplate}
          remove={removeWorkoutTemplate}
        />
      </div>
    </li>
  );
}
