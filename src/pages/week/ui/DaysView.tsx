import { Link } from 'react-router';
import { byTime } from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import {
  dayAndMonth,
  fromDay,
  weekdayName,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { placeOnDay, useTaskDrag } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';

export default function DaysView({ planner, day, today }: ViewProps) {
  const { dragged, drag } = useTaskDrag();

  const column = (date: string | null) => ({
    'data-drop': date ?? '',
    'data-over': (dragged?.place && dragged.place.date === date) || undefined,
  });
  const content = (date: string | null) => (
    <>
      <ul>
        {planner.tasks
          .filter((task) => task.date === date)
          .sort(byTime)
          .map((task) => (
            <TaskItem
              key={task.id}
              planner={planner}
              task={task}
              moving={dragged?.task.id === task.id}
              onGrab={(event) => drag(event, task, placeOnDay(task))}
            />
          ))}
      </ul>
      <button type="button" className="add" onClick={() => newTask(date)}>
        <Icon name="plus" />
        Добавить
      </button>
    </>
  );

  return (
    <>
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
            {content(d)}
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
          {content(null)}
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
