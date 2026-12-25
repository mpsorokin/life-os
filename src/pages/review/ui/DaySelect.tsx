import {
  changePlanner,
  planNext,
  type Task,
} from '@/entities/planner/index.ts';
import { shortDate, weekOf } from '@/shared/lib/index.ts';
import type { StepProps } from './props.ts';

// The whole week or one of its days that have not passed
export default function DaySelect(
  props: Pick<StepProps, 'review' | 'next' | 'today'> & { task: Task },
) {
  const { review, next, today, task } = props;
  const days = weekOf(next).filter((day) => day >= today || day === task.date);
  return (
    <select
      className="field"
      aria-label={`Day: ${task.title}`}
      value={task.date ?? ''}
      onChange={({ target: { value } }) =>
        changePlanner((p) =>
          planNext(p, review.id, { id: task.id, date: value || null }),
        )
      }
    >
      <option value="">Any day</option>
      {days.map((day) => (
        <option key={day} value={day}>
          {shortDate(day)}
        </option>
      ))}
    </select>
  );
}
