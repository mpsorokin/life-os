import {
  fullDays,
  lengthLabel,
  loadOf,
  reviewOutcome,
  tasksInWeek,
} from '@/entities/planner/index.ts';
import { calendarStore, dayLimit } from '@/entities/account/index.ts';
import {
  counted,
  longDate,
  useStoredValue,
  weekLabel,
} from '@/shared/lib/index.ts';
import { outcomeLabel } from '../model/labels.ts';
import type { StepProps } from './props.ts';

// What the choices lead to, before anything is done
export default function Effects(props: StepProps) {
  const { planner, after, review, next, today } = props;
  const limit = dayLimit(useStoredValue(calendarStore));
  const { count, minutes } = loadOf(tasksInWeek(after, next));
  return (
    <section className="card review-effects" aria-label="What will change">
      <h2 tabIndex={-1}>What will change</h2>
      <p>{outcomeLabel(reviewOutcome(planner, review, today))}</p>
      <p className="muted">
        {weekLabel(next)}: {counted(count, 'open task')}
        {count > 0 && `, about ${lengthLabel(minutes)}`}.
      </p>
      <ul>
        {fullDays(after, review, today, limit).map((day) => (
          <li key={day.day}>
            Too much for {longDate(day.day)}: about {lengthLabel(day.minutes)}{' '}
            in {counted(day.count, 'task')}, and a day holds{' '}
            {lengthLabel(limit)}.
          </li>
        ))}
      </ul>
    </section>
  );
}
