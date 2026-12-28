import { useRef, useState, type ReactNode } from 'react';
import {
  canFinish,
  changeDraft,
  changePlanner,
  changeWithUndo,
  currentPlanner,
  elapsedOf,
  finishWorkout,
  isRoundDone,
  lengthLabel,
  markFilled,
  minutesFrom,
  nextSet,
  startRest,
  tasksToClose,
  withoutRest,
  workoutTitle,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isDay, shortDate, useFocusNext } from '@/shared/lib/index.ts';
import { hasWrongField } from '@/shared/ui/index.ts';
import { closedSteps } from '../model/outcome.ts';
import Exercises from './Exercises.tsx';
import FinishResult from './FinishResult.tsx';
import FinishSummary from './FinishSummary.tsx';
import MinutesField from './MinutesField.tsx';
import OpenSets from './OpenSets.tsx';
import PlannedAs from './PlannedAs.tsx';
import SessionBar from './SessionBar.tsx';

interface Props {
  planner: Planner;
  workout: Workout;
  today: string;
  starts: ReactNode; // nothing while another workout is unfinished
  onEdit: () => void;
  onSaveTemplate: () => void;
  onRepeat?: () => void; // nothing while another workout is unfinished
  onFinished: (steps: string[]) => void; // the steps of skills it has closed
  closed?: string[]; // set right after it was finished
  onDelete: () => void;
}

export default function WorkoutCard(props: Props) {
  const { planner, workout, today, starts } = props;
  const { id, done } = workout;
  const clock = done ? undefined : workout.clock;
  const change = (next: (workout: Workout) => Workout) =>
    changePlanner((p) => changeDraft(p, id, next));

  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const [asks, setAsks] = useState(false);
  // What the clock showed when Finish was pressed, and the length made of it
  const [ranMs, setRanMs] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<number>();
  // Another task to close than the one it was planned as, '' is none
  const [picked, setPicked] = useState<string>();

  // The set that was marked last, and whether a rest after it is offered
  const [marked, setMarked] = useState<string | null>(null);
  const [offersRest, setOffersRest] = useState(false);
  const next = nextSet(workout, marked ?? workout.rest?.set);
  const mark = (set: string, completed: boolean) => {
    setOffersRest(completed);
    if (!completed) return;
    setMarked(set);
    if (workout.rest) change(withoutRest); // it was before this set
  };

  const askToFinish = () => {
    if (hasWrongField(root.current)) return;
    const ran = clock ? elapsedOf(clock, Date.now()) : null;
    setRanMs(ran);
    setMinutes(ran === null ? undefined : minutesFrom(ran));
    setAsks(true);
  };

  const finish = (all: boolean) => {
    if (hasWrongField(root.current)) return;
    const before = currentPlanner();
    changePlanner((p) => {
      const stored = p.workouts.find((w) => w.id === id);
      if (!stored) return p;
      const ready = all ? markFilled(stored) : stored;
      return finishWorkout(p, {
        ...ready,
        ...(stored.clock && { minutes }),
        ...(picked !== undefined && { taskId: picked || undefined }),
      });
    }, 'Workout recorded');
    props.onFinished(closedSteps(before, currentPlanner()));
  };

  return (
    <section
      ref={root}
      id={id}
      tabIndex={-1}
      className="card"
      aria-label={done ? 'Workout' : 'New workout'}
    >
      <div className="card-top workout-top">
        <h2>
          {done
            ? `${workoutTitle(workout)}, ${shortDate(workout.date)}`
            : 'New workout'}
        </h2>
        {!done && (
          <input
            type="date"
            aria-label="Day of the workout"
            max={today}
            value={workout.date}
            onChange={({ target: { value: date } }) => {
              if (isDay(date) && date <= today) change((w) => ({ ...w, date }));
            }}
          />
        )}
      </div>
      {!done && (
        <input
          className="field workout-name"
          aria-label="Name of the workout"
          placeholder="Workout"
          value={workout.name}
          onChange={({ target: { value: name } }) =>
            change((w) => ({ ...w, name }))
          }
        />
      )}
      {clock && (
        <SessionBar
          workout={workout}
          clock={clock}
          offersRest={
            offersRest &&
            next !== undefined &&
            marked !== null &&
            isRoundDone(workout, marked)
          }
          next={next}
          onChange={change}
          onRest={(seconds) => {
            setOffersRest(false);
            if (marked !== null)
              change((w) => startRest(w, marked, seconds, Date.now()));
          }}
          onNoRest={() => setOffersRest(false)}
          onNext={(set) =>
            root.current
              ?.querySelector<HTMLElement>(
                `[data-set="${CSS.escape(set)}"] .set-reps`,
              )
              ?.focus()
          }
        />
      )}
      {done && props.closed && (
        <FinishResult
          planner={planner}
          workout={workout}
          steps={props.closed}
        />
      )}
      <Exercises
        planner={planner}
        workout={workout}
        canLink={!done}
        onMark={clock && mark}
        onChange={
          done
            ? undefined
            : (edited, removed) => {
                const edit = (w: Workout) => ({
                  ...w,
                  items: edited(w.items),
                });
                if (removed)
                  changeWithUndo((p) => changeDraft(p, id, edit), removed);
                else change(edit);
              }
        }
      />
      {!done && !clock && (
        <MinutesField
          minutes={workout.minutes}
          onChange={(length) => change((w) => ({ ...w, minutes: length }))}
        />
      )}
      {workout.template && (
        <p className="muted">From the template “{workout.template.name}”</p>
      )}
      <PlannedAs
        planner={planner}
        workout={workout}
        onUnlink={() => root.current?.focus()}
      />
      {done && workout.minutes !== undefined && (
        <p className="muted">It took {lengthLabel(workout.minutes)}</p>
      )}
      {!done && asks && (
        <OpenSets
          workout={workout}
          verb="Finish"
          onGo={finish}
          onCancel={() => {
            focusNext('.workout-finish');
            setAsks(false);
          }}
        >
          <FinishSummary
            workout={workout}
            ranMs={ranMs}
            minutes={minutes}
            onMinutes={setMinutes}
            tasks={tasksToClose(planner, workout)}
            task={picked ?? workout.taskId ?? ''}
            onTask={setPicked}
          />
        </OpenSets>
      )}
      <div className="form-actions">
        {done ? (
          <>
            {props.onRepeat && (
              <button
                type="button"
                className="btn soft"
                onClick={props.onRepeat}
              >
                Repeat this workout
              </button>
            )}
            <button
              type="button"
              className="btn soft"
              onClick={props.onSaveTemplate}
            >
              Save as template
            </button>
            <button type="button" className="btn soft" onClick={props.onEdit}>
              Edit
            </button>
          </>
        ) : (
          !asks && (
            <button
              type="button"
              className="btn workout-finish"
              disabled={!canFinish(workout)}
              onClick={askToFinish}
            >
              Finish the workout
            </button>
          )
        )}
        <button type="button" className="btn soft" onClick={props.onDelete}>
          {done ? 'Delete' : 'Discard'}
        </button>
      </div>
      {done && starts && (
        <div className="workout-next">
          <h3>New workout</h3>
          {starts}
        </div>
      )}
    </section>
  );
}
