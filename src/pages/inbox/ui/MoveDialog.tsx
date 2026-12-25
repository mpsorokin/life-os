import { useState } from 'react';
import {
  dueLabel,
  lengthLabel,
  previewMove,
  type Place,
  type Planner,
} from '@/entities/planner/index.ts';
import { moveTasks, whenLabel } from '@/features/edit-task/index.ts';
import { counted, isDay, mondayOf } from '@/shared/lib/index.ts';
import { Dialog, Segment } from '@/shared/ui/index.ts';

const TARGETS = [
  ['week', 'This week'],
  ['day', 'A day'],
  ['someday', 'Someday'],
] as const;
type Target = (typeof TARGETS)[number][0];

interface Props {
  planner: Planner;
  ids: string[];
  today: string;
  onClose: () => void;
  onMoved: () => void;
}

// Where several tasks go and what it leads to. Nothing moves until it is confirmed.
export default function MoveDialog(props: Props) {
  const { planner, ids, today, onClose, onMoved } = props;
  const [target, setTarget] = useState<Target>('week');
  const [day, setDay] = useState(today);
  const place: Place =
    target === 'day'
      ? { date: day, time: null }
      : target === 'week'
        ? { date: null, week: mondayOf(today), time: null }
        : { date: null, time: null, someday: true };
  const ready = target !== 'day' || isDay(day);
  const { tasks, planned } = previewMove(planner, ids, place);

  return (
    <Dialog title={`Move ${counted(ids.length, 'task')}`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          moveTasks(ids, place);
          onMoved();
        }}
      >
        <fieldset>
          <legend>Where to</legend>
          <Segment options={TARGETS} value={target} onChange={setTarget} />
        </fieldset>
        {target === 'day' && (
          <label>
            Day
            <input
              type="date"
              value={day}
              onChange={(event) => setDay(event.target.value)}
            />
          </label>
        )}
        {ready && (
          <section aria-label="What will change">
            <p>
              Inbox → <b>{whenLabel(place)}</b>
            </p>
            <ul className="move-list">
              {tasks.map(({ task, late }) => (
                <li key={task.id}>
                  {task.title}
                  {task.due && (
                    <span data-late={late || undefined}>
                      {dueLabel(task.due)}
                      {late && ', that is earlier'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {target !== 'someday' && (
              <p className="muted">
                {planned.count > 0
                  ? `Already there: ${counted(planned.count, 'open task')}, about ${lengthLabel(planned.minutes)}.`
                  : 'Nothing is planned there yet.'}
              </p>
            )}
          </section>
        )}
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!ready}>
            Move
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
