import { profileStore } from '@/entities/account/index.ts';
import {
  doneItems,
  lengthLabel,
  spanLabel,
  spanOf,
  wasLeftOn,
  type Task,
  type Workout,
} from '@/entities/planner/index.ts';
import { counted, useStoredValue } from '@/shared/lib/index.ts';
import { totalsLabel } from '../model/labels.ts';
import MinutesField from './MinutesField.tsx';

interface Props {
  workout: Workout;
  ranMs: number | null; // what the clock showed, null: there is none
  minutes: number | undefined;
  onMinutes: (minutes: number | undefined) => void;
  tasks: Task[]; // those it may close
  task: string; // the chosen one, '' is none
  onTask: (id: string) => void;
}

// What is going to be recorded. The length can be corrected: the clock may have been
// left on, or that of the device was changed.
export default function FinishSummary(props: Props) {
  const { workout, ranMs } = props;
  const { units } = useStoredValue(profileStore);
  const items = doneItems(workout);
  const sets = items.flatMap((item) => item.sets).length;
  const chosen = props.tasks.find(({ id }) => id === props.task);
  return (
    <>
      <p>
        <b>
          Done: {counted(sets, 'set')} of {counted(items.length, 'exercise')}.
        </b>{' '}
        {totalsLabel(workout, units)}
      </p>
      {ranMs !== null && (
        <>
          <MinutesField minutes={props.minutes} onChange={props.onMinutes} />
          {wasLeftOn(ranMs) && (
            <p>
              The clock ran for {lengthLabel(Math.round(ranMs / 60_000))}, so it
              was probably left on. Write how long you trained, or leave it
              empty.
            </p>
          )}
        </>
      )}
      {props.tasks.length > 0 && (
        <label className="workout-minutes workout-closes">
          Task to close
          <select
            className="field"
            value={chosen?.id ?? ''}
            onChange={(event) => props.onTask(event.target.value)}
          >
            <option value="">None</option>
            {props.tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {optionOf(task)}
              </option>
            ))}
          </select>
        </label>
      )}
      {chosen?.step && !chosen.done && (
        <p>It closes only if the result of its step is reached.</p>
      )}
    </>
  );
}

function optionOf(task: Task): string {
  const span = spanOf(task);
  return [task.title, span && spanLabel(span), task.done && 'done already']
    .filter(Boolean)
    .join(', ');
}
