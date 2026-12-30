import { useState, type SubmitEvent } from 'react';
import {
  changeWithUndo,
  courseDays,
  lengthLabel,
  planCourse,
  type CoursePlan,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, fullDate, shortDate, uid } from '@/shared/lib/index.ts';
import {
  Check,
  Dialog,
  Fold,
  Segment,
  WeekdayPicker,
} from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  today: string;
  onClose: () => void;
}

const MINUTES = [60, 90, 120, 180] as const;

// Spreads the open lessons over days. Nothing is stored until the button is pressed.
export default function PlanDialog({ planner, today, onClose }: Props) {
  const [plan, setPlan] = useState<CoursePlan>({
    from: today,
    days: [1, 2, 3, 4, 5],
    minutes: 60,
    isWhole: false,
    isAgain: false,
  });
  const change = (part: Partial<CoursePlan>) => setPlan({ ...plan, ...part });
  const days = plan.from ? courseDays(planner, plan) : [];
  const lessons = days.reduce((sum, { items }) => sum + items.length, 0);
  const moved = days
    .flatMap(({ items }) => items)
    .filter(({ isMoved }) => isMoved).length;
  const first = days[0];
  const last = days.at(-1);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    changeWithUndo(
      (p) => planCourse(p, courseDays(p, plan), today, uid),
      `${counted(lessons, 'task')} planned`,
    );
    onClose();
  };

  return (
    <Dialog title="Plan lessons" onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          From
          <input
            type="date"
            min={today}
            value={plan.from}
            onChange={({ target }) => change({ from: target.value })}
          />
        </label>
        <fieldset>
          <legend>Days of the week</legend>
          <WeekdayPicker
            label="Days of the week"
            days={plan.days}
            onChange={(chosen) => change({ days: chosen })}
          />
        </fieldset>
        <fieldset>
          <legend>Time in one day</legend>
          <Segment
            options={MINUTES.map((n) => [n, lengthLabel(n)] as const)}
            value={plan.minutes}
            onChange={(minutes) => change({ minutes })}
          />
        </fieldset>
        <p className="muted">
          An intermediate lesson takes 60 minutes, an advanced one 90, the
          interview 120. One that is longer than the time of a day gets a day of
          its own.
        </p>
        <Check
          checked={plan.isWhole}
          onChange={(isWhole) => change({ isWhole })}
        >
          The advanced level too
        </Check>
        <Check
          checked={plan.isAgain}
          onChange={(isAgain) => change({ isAgain })}
        >
          Move the lessons that are planned already
        </Check>
        <div className="box" role="status">
          {first && last
            ? `${counted(lessons, 'task')} on ${counted(days.length, 'day')}: ${fullDate(first.day)} – ${fullDate(last.day)}`
            : plan.days.length === 0
              ? 'Choose at least one day of the week.'
              : 'Nothing to plan: every open lesson has its day.'}
          {moved > 0 &&
            `. ${counted(moved, 'task')} planned too early will move: the interview comes after the first level, and the advanced level after the interview.`}
        </div>
        {days.length > 0 && (
          <Fold title="Show the days">
            {() => (
              <ul className="course-days">
                {days.map(({ day, items }) => (
                  <li key={day}>
                    <b>{shortDate(day)}</b>
                    <span>{items.map(({ title }) => title).join(', ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Fold>
        )}
        <div className="form-actions form-end">
          <button type="submit" className="btn" disabled={days.length === 0}>
            Plan
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
