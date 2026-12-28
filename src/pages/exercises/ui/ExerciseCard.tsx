import { Link } from 'react-router';
import { profileStore } from '@/entities/account/index.ts';
import {
  archiveExercise,
  canRemove,
  changeWithUndo,
  loadDoubt,
  MUSCLES,
  removeExercise,
  settleLoads,
  unclearLoads,
  type ExerciseDefinition,
  type GymMetric,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { exerciseHistory } from '../model/history.ts';
import ExerciseHistory from './ExerciseHistory.tsx';
import ExerciseImage from './ExerciseImage.tsx';
import ExerciseProgress from './ExerciseProgress.tsx';
import MaxEstimator from './MaxEstimator.tsx';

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

const BackToList = ({ path }: { path: string }) => (
  <Link className="add" to={path}>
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
  const history = exerciseHistory(planner, id, props.metric);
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
      className="exercise-card"
      aria-label="Exercise"
    >
      <BackToList path={props.listPath} />
      <div className="exercise-overview">
        <div className="card exercise-profile">
          <ExerciseImage exercise={exercise} />
          <div>
            <h2>{name}</h2>
            {about.length > 0 && <p className="muted">{about.join(' · ')}</p>}
            {aliases.length > 0 && (
              <p className="muted">Also found as {aliases.join(', ')}</p>
            )}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Edit"
            onClick={props.onEdit}
          >
            <Icon name="pencil" />
          </button>
        </div>
        {history.sessions.length > 0 ? (
          <ExerciseProgress
            history={history}
            units={units}
            onMetric={props.onMetric}
          />
        ) : (
          <div className="card exercise-empty">
            <h3>Progress</h3>
            <p className="muted">No finished workout has it yet.</p>
          </div>
        )}
        <div className="card exercise-manage">
          <MaxEstimator units={units} />
          <div className="form-actions">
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
        </div>
      </div>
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

      {history.sessions.length > 0 && (
        <ExerciseHistory history={history} units={units} id={id} />
      )}
    </section>
  );
}

export function NoExercise(props: { asked: string; listPath: string }) {
  return (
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
