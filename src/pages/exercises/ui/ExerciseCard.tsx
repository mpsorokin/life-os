import { Link } from 'react-router';
import { profileStore } from '@/entities/account/index.ts';
import {
  archiveExercise,
  canRemove,
  changeWithUndo,
  exerciseLog,
  loadDoubt,
  MUSCLES,
  removeExercise,
  settleLoads,
  unclearLoads,
  workoutTitle,
  type ExerciseDefinition,
  type GymMetric,
  type Planner,
} from '@/entities/planner/index.ts';
import { setsLabel } from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, fullDate, useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import ExerciseProgress from './ExerciseProgress.tsx';
import MaxEstimator from './MaxEstimator.tsx';

const SHOWN = 5;

// What is asked about imported weights, and what the button says to it
const DOUBTS = {
  body: [
    'the weight of your body may be in them, or a counterweight',
    'It is only the added weight',
  ],
  pair: [
    'they may be of one dumbbell or of both',
    'It is the weight of one dumbbell',
  ],
  unknown: ['the file does not say', 'It is the weight lifted'],
} as const;

// Only where the list is not beside the card
const BackToList = ({ path }: { path: string }) => (
  <Link className="add exercise-back" to={path}>
    <Icon name="chevron-left" />
    All exercises
  </Link>
);

interface Props {
  planner: Planner;
  exercise: ExerciseDefinition;
  listPath: string;
  metric: GymMetric | undefined; // chosen, else the one that suits it
  onMetric: (metric: GymMetric) => void;
  onEdit: () => void;
  onRemoved: () => void | Promise<void>; // leaves its address
}

export default function ExerciseCard(props: Props) {
  const { planner, exercise } = props;
  const { id, name, aliases, archived } = exercise;
  const { units } = useStoredValue(profileStore);
  const log = exerciseLog(planner, id);
  const unclear = unclearLoads(planner, id);
  const [doubt, answer] = DOUBTS[loadDoubt(planner, id) ?? 'unknown'];
  const about = [
    archived && 'Archived',
    exercise.muscle && MUSCLES[exercise.muscle],
    exercise.equipment,
  ].filter(Boolean);

  const remove = async () => {
    // Out of its address first, or the page would say that it is not found.
    await props.onRemoved();
    changeWithUndo((p) => removeExercise(p, id), `${name} deleted`);
  };

  return (
    <section
      id={id}
      tabIndex={-1}
      className="card exercise-card"
      aria-label="Exercise"
    >
      <BackToList path={props.listPath} />
      <h2>{name}</h2>
      {about.length > 0 && <p className="muted">{about.join(', ')}</p>}
      {aliases.length > 0 && (
        <p className="muted">Also found as {aliases.join(', ')}</p>
      )}
      <h3>Last results</h3>
      {log.length === 0 ? (
        <p className="muted">No finished workout has it yet.</p>
      ) : (
        <ul className="exercise-rows" aria-label="Last results">
          {log.slice(0, SHOWN).map(({ workout, item }) => (
            <li key={`${workout.id}/${item.id}`}>
              <Link to={pathTo.workout(workout.id)}>
                <b>{setsLabel(item, units, ' / ')}</b>
                <span>
                  {fullDate(workout.date)}. {workoutTitle(workout)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {log.length > SHOWN && (
        <Link className="add" to={pathTo.workoutsWith(id)}>
          In the journal:{' '}
          {counted(
            new Set(log.map(({ workout }) => workout.id)).size,
            'workout',
          )}
        </Link>
      )}
      {log.length > 0 && (
        <ExerciseProgress
          planner={planner}
          id={id}
          metric={props.metric}
          units={units}
          onMetric={props.onMetric}
        />
      )}
      {unclear > 0 && (
        <div className="exercise-doubt">
          <p>
            What the weights mean is not clear in{' '}
            {counted(unclear, 'imported workout')}: {doubt}. They are shown as
            they were written and are left out of the volume and the best sets.
          </p>
          <button
            type="button"
            className="btn soft"
            onClick={() =>
              changeWithUndo(
                (p) => settleLoads(p, id),
                `${name}: the weights count now`,
              )
            }
          >
            {answer}
          </button>
        </div>
      )}
      <MaxEstimator units={units} />
      <div className="form-actions">
        <button type="button" className="btn soft" onClick={props.onEdit}>
          Edit
        </button>
        <button
          type="button"
          className="btn soft"
          onClick={() =>
            changeWithUndo(
              (p) => archiveExercise(p, id, !archived),
              archived ? `${name} is back` : `${name} archived`,
            )
          }
        >
          {archived ? 'Bring back' : 'Archive'}
        </button>
        {canRemove(planner, id) && (
          <button
            type="button"
            className="btn soft"
            onClick={() => void remove()}
          >
            Delete
          </button>
        )}
      </div>
    </section>
  );
}

// In place of the card: nothing is chosen, or it is not there
export function NoExercise(props: { asked: string | null; listPath: string }) {
  return props.asked === null ? (
    <section className="card exercise-card" aria-label="Nothing chosen">
      <p className="muted">
        Choose an exercise to see its last results, its names and its group.
      </p>
    </section>
  ) : (
    <section
      id={props.asked}
      tabIndex={-1}
      className="card exercise-card"
      aria-label="Exercise not found"
    >
      <BackToList path={props.listPath} />
      <h2>Exercise not found</h2>
      <p className="muted">
        It has been deleted, or the link is from another device.
      </p>
    </section>
  );
}
