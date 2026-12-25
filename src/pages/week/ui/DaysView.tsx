import { Link } from 'react-router';
import {
  byTime,
  deadlinesOn,
  inboxTasks,
  tasksOfWeek,
  tasksOn,
  type Task,
} from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import {
  dayLink,
  fromDay,
  longDate,
  mondayOf,
  weekdayName,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { placeOnDay, useTaskDrag, WEEK } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';

export default function DaysView({ planner, day, today, now }: ViewProps) {
  const { dragged, drag } = useTaskDrag();

  const monday = mondayOf(day);

  const column = (date: string | null, week?: string) => ({
    'data-drop': week ? WEEK + week : (date ?? ''),
    'data-over':
      (dragged?.place &&
        dragged.place.date === date &&
        dragged.place.week === week) ||
      undefined,
  });
  const content = (tasks: Task[], date: string | null, week?: string) => (
    <>
      <ul>
        {[
          ...tasks.sort(byTime),
          ...(date ? deadlinesOn(planner, date) : []),
        ].map((task) => (
          <TaskItem
            key={task.id}
            planner={planner}
            task={task}
            now={now}
            action={<TimerButton planner={planner} task={task} />}
            moving={dragged?.task.id === task.id}
            onGrab={(event) => drag(event, task, placeOnDay(task))}
          />
        ))}
      </ul>
      <button
        type="button"
        className="add"
        onClick={() => newTask(date, { week })}
      >
        <Icon name="plus" />
        Add
      </button>
    </>
  );

  return (
    <>
      <section
        className="week-day week-whole"
        aria-label="For the week"
        {...column(null, monday)}
      >
        <h2>
          <Icon name="calendar-days" />
          For the week
        </h2>
        {content(tasksOfWeek(planner, monday), null, monday)}
      </section>
      <div className="week">
        {weekOf(day).map((d) => (
          <section
            key={d}
            className="week-day"
            aria-label={longDate(d)}
            data-today={d === today || undefined}
            {...column(d)}
          >
            <Link to={dayLink(d, today)} draggable={false}>
              <b>{fromDay(d).getDate()}</b>
              {weekdayName(d)}
            </Link>
            {content(tasksOn(planner, d), d)}
          </section>
        ))}
        <section
          className="week-day week-inbox"
          aria-label="No date"
          {...column(null)}
        >
          <h2>
            <Icon name="inbox" />
            No date
          </h2>
          {content(inboxTasks(planner), null)}
        </section>
      </div>
      <p className="muted week-tip">
        Drag a task to another day or tap it to change its date. On a phone,
        hold the task first.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
