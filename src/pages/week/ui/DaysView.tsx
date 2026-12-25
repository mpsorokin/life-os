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
  dayAndMonth,
  fromDay,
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
        Добавить
      </button>
    </>
  );

  return (
    <>
      <section
        className="week-day week-whole"
        aria-label="За неделю"
        {...column(null, monday)}
      >
        <h2>
          <Icon name="calendar-days" />
          За неделю
        </h2>
        {content(tasksOfWeek(planner, monday), null, monday)}
      </section>
      <div className="week">
        {weekOf(day).map((d) => (
          <section
            key={d}
            className="week-day"
            aria-label={`${weekdayName(d)}, ${dayAndMonth(d)}`}
            data-today={d === today || undefined}
            {...column(d)}
          >
            <Link to={d === today ? '/' : `/?day=${d}`} draggable={false}>
              <b>{fromDay(d).getDate()}</b>
              {weekdayName(d)}
            </Link>
            {content(tasksOn(planner, d), d)}
          </section>
        ))}
        <section
          className="week-day week-inbox"
          aria-label="Без даты"
          {...column(null)}
        >
          <h2>
            <Icon name="inbox" />
            Без даты
          </h2>
          {content(inboxTasks(planner), null)}
        </section>
      </div>
      <p className="muted week-tip">
        Перетащите дело на другой день или нажмите на него, чтобы изменить дату.
        На телефоне сначала задержите палец на деле.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
