import {
  addDays,
  dayAndMonth,
  mondayOf,
  toMinutes,
  weekLabel,
} from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import type { TaskForm } from './useTaskForm.ts';

// Until this hour a time may mean the night after the day
const MORNING = 6 * 60;

const KINDS = [
  ['day', 'Day'],
  ['week', 'Week'],
  ['inbox', 'Inbox'],
  ['someday', 'Someday'],
] as const;

// Where a task goes: a day with a time, a week, the inbox or someday
export default function WhenFields(props: { form: TaskForm; today: string }) {
  const { form, today } = props;
  const { task, patch, kind, week } = form;
  const thisWeek = mondayOf(today);
  const weeks = [0, 7, 14, 21, 28].map((n) => addDays(thisWeek, n));
  if (!weeks.includes(week)) weeks.push(week);
  weeks.sort();

  return (
    <>
      <fieldset>
        <legend>When</legend>
        <Segment options={KINDS} value={kind} onChange={form.choose} />
      </fieldset>
      {kind === 'week' && (
        <label>
          Which week
          <select
            value={week}
            onChange={(event) => patch({ week: event.target.value })}
          >
            {weeks.map((monday) => (
              <option key={monday} value={monday}>
                {monday === thisWeek && 'This one: '}
                {weekLabel(monday)}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'day' && (
        <div className="form-pair">
          <label>
            Day
            <input
              type="date"
              value={task.date ?? ''}
              onChange={(event) => form.changeDate(event.target.value || null)}
            />
          </label>
          <label>
            Time
            <input
              type="time"
              disabled={!task.date}
              value={task.time ?? ''}
              onChange={(event) => form.changeTime(event.target.value || null)}
            />
          </label>
        </div>
      )}
      {kind === 'day' &&
        task.date &&
        task.time &&
        (task.night || toMinutes(task.time) < MORNING) && (
          <label className="form-check">
            <input
              type="checkbox"
              checked={task.night ?? false}
              onChange={(event) =>
                patch({ night: event.target.checked || undefined })
              }
            />
            After midnight, on {dayAndMonth(addDays(task.date, 1))}
          </label>
        )}
    </>
  );
}
