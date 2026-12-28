import { useState } from 'react';
import {
  changePlanner,
  chooseFor,
  deadlinesUntil,
  reviewRows,
  targetsFor,
  type ReviewTarget,
} from '@/entities/planner/index.ts';
import { addDays, counted, isDay } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import { groupRows, type GroupOrder } from '../model/groups.ts';
import { TARGETS } from '../model/labels.ts';
import Deadlines from './Deadlines.tsx';
import Effects from './Effects.tsx';
import type { StepProps } from './props.ts';
import SortRow from './SortRow.tsx';

const ORDERS = [
  ['day', 'By day'],
  ['project', 'By project'],
] as const;
// Skipping makes sense for one occurrence at a time.
const FOR_MANY: ReviewTarget[] = [
  'next',
  'day',
  'inbox',
  'someday',
  'done',
  'leave',
];

export default function SortOut(props: StepProps) {
  const { planner, review, next, today, now } = props;
  const [order, setOrder] = useState<GroupOrder>('day');
  const [chosen, setChosen] = useState<string[]>([]);
  const [target, setTarget] = useState<ReviewTarget>('next');
  const [day, setDay] = useState(next);

  const rows = reviewRows(planner, review, today);
  // One that is done or deleted meanwhile has nothing to choose from.
  const open = rows.filter(({ task }) => targetsFor(planner, task).length > 1);
  const picked = open.filter(({ was }) => chosen.includes(was.id));
  const isReady = target !== 'day' || (isDay(day) && day >= today);
  const undecided = rows.filter(({ choice }) => !choice).length;
  const shown = new Set(rows.map(({ was }) => was.id));
  const deadlines = deadlinesUntil(planner, today, addDays(next, 6)).filter(
    ({ id }) => !shown.has(id),
  );

  return (
    <>
      <section className="card" aria-label="Not done">
        <div className="card-top review-top">
          <h2 tabIndex={-1}>Not done</h2>
          <span>
            {counted(rows.length, 'task')}
            {undecided > 0 && undecided < rows.length && `, ${undecided} to go`}
          </span>
        </div>
        {rows.length === 0 ? (
          <p className="muted">Everything planned for the week is done.</p>
        ) : (
          <>
            <p className="muted">
              Choose what to do with each task: it happens when you finish the
              review. One without a choice stays as it is. A task opened by its
              name is changed at once, and deleting this draft does not take
              that back.
            </p>
            <div className="review-tools">
              <Segment
                label="Group the tasks"
                options={ORDERS}
                value={order}
                onChange={setOrder}
              />
              {open.length > 1 && (
                <label className="form-check">
                  <input
                    type="checkbox"
                    checked={picked.length === open.length}
                    onChange={(event) =>
                      setChosen(
                        event.target.checked
                          ? open.map(({ was }) => was.id)
                          : [],
                      )
                    }
                  />
                  Choose all
                </label>
              )}
            </div>
            {groupRows(planner, rows, order, now).map((group) => (
              <section
                key={group.name}
                className="review-group"
                aria-label={group.name}
              >
                <h3>{group.name}</h3>
                <ul>
                  {group.rows.map((row) => (
                    <SortRow
                      key={row.was.id}
                      {...props}
                      row={row}
                      isPicked={picked.includes(row)}
                      onPick={(on) =>
                        setChosen(
                          on
                            ? [...chosen, row.was.id]
                            : chosen.filter((id) => id !== row.was.id),
                        )
                      }
                    />
                  ))}
                </ul>
              </section>
            ))}
            {picked.length > 0 && (
              <form
                className="review-bar"
                aria-label="For the chosen tasks"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!isReady) return;
                  const ids = picked.map(({ was }) => was.id);
                  changePlanner((p) =>
                    chooseFor(p, review.id, ids, target, day),
                  );
                  setChosen([]);
                }}
              >
                <select
                  className="field"
                  aria-label="What to do with the chosen tasks"
                  value={target}
                  onChange={({ target: { value } }) =>
                    setTarget(FOR_MANY.find((id) => id === value) ?? 'next')
                  }
                >
                  {FOR_MANY.map((id) => (
                    <option key={id} value={id}>
                      {TARGETS[id]}
                    </option>
                  ))}
                </select>
                {target === 'day' && (
                  <input
                    type="date"
                    aria-label="Day for the chosen tasks"
                    min={today}
                    value={day}
                    onChange={(event) => setDay(event.target.value)}
                  />
                )}
                <button type="submit" className="btn" disabled={!isReady}>
                  Set for {counted(picked.length, 'task')}
                </button>
              </form>
            )}
          </>
        )}
      </section>
      <Deadlines {...props} tasks={deadlines} />
      <Effects {...props} />
    </>
  );
}
