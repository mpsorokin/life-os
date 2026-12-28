import {
  exercisesOf,
  loadDoubt,
  NEW_EXERCISE,
  type ExerciseChoice,
  type ExerciseRow,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';

const NOT_CHOSEN = '?';
// What the planner takes a weight for
const CLEAR = {
  body: 'Only the added weight, without my body',
  pair: 'Of one dumbbell',
  unknown: 'The weight lifted',
};

const loadsLabel = ([least, most]: [number, number]) =>
  least === most ? `${least} kg` : `${least}–${most} kg`;

interface Props {
  planner: Planner;
  rows: ExerciseRow[];
  chosen: Record<string, ExerciseChoice>; // by the key of the name
  onChange: (key: string, choice: ExerciseChoice) => void;
}

// Which exercise each name is, and what its weights mean
export default function ImportExercises(props: Props) {
  const { planner, rows, chosen, onChange } = props;
  const all = exercisesOf(planner);
  return (
    <section aria-label="Exercises in the files">
      <h3>Exercises in the files</h3>
      <p className="muted">
        Weights that are not clear are kept as they were written, and stay out
        of the volume and the best sets. You can settle that later on the page
        of the exercise.
      </p>
      <ul className="gym-exercises">
        {rows.map(({ key, name, found, loads, ...row }) => {
          const { to = null, isClear = false } = chosen[key] ?? {};
          return (
            <li key={key}>
              <div>
                <b>{name}</b>
                <span>
                  {counted(row.workouts, 'workout')}, {counted(row.sets, 'set')}
                  {loads && `, ${loadsLabel(loads)}`}
                </span>
              </div>
              <label>
                In the planner
                <select
                  aria-label={`${name}, in the planner`}
                  value={to ?? NOT_CHOSEN}
                  data-undecided={to === null || undefined}
                  onChange={({ target: { value } }) =>
                    onChange(key, {
                      to: value,
                      isClear: loadDoubt(planner, value) === null,
                    })
                  }
                >
                  {to === null && (
                    <option value={NOT_CHOSEN} disabled>
                      Choose: several have this name
                    </option>
                  )}
                  {found.length === 0 && (
                    <option value={NEW_EXERCISE}>New: {name}</option>
                  )}
                  {all.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>
              </label>
              {loads && (
                <label>
                  The weights are
                  <select
                    aria-label={`${name}, the weights are`}
                    value={isClear ? 'clear' : 'unclear'}
                    onChange={({ target: { value } }) =>
                      onChange(key, { to, isClear: value === 'clear' })
                    }
                  >
                    <option value="unclear">Not clear yet</option>
                    <option value="clear">
                      {CLEAR[loadDoubt(planner, to) ?? 'unknown']}
                    </option>
                  </select>
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
