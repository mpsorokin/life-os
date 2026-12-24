import { useState, type DragEvent } from 'react';
import { Link } from 'react-router';
import {
  byTime,
  changePlanner,
  saveTask,
  usePlanner,
} from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  fromDay,
  useDayParam,
  weekdayName,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon, WeekSwitch } from '@/shared/ui/index.ts';
import './week.css';

export default function WeekPage() {
  const { today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const [over, setOver] = useState<string | null>(null);
  const days = weekOf(day);

  // Дело без даты теряет время и отметку «главное».
  const move = (id: string, date: string | null) =>
    changePlanner((p) => {
      const task = p.tasks.find((t) => t.id === id);
      if (!task || task.date === date) return p;
      return saveTask(p, {
        ...task,
        date,
        ...(date ? {} : { time: null, main: false }),
      });
    });

  const column = (date: string | null) => {
    const key = date ?? 'inbox';
    return {
      'data-over': over === key || undefined,
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        setOver(key);
      },
      onDragLeave: () => setOver(null),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        setOver(null);
        move(event.dataTransfer.getData('text/plain'), date);
      },
    };
  };

  const content = (date: string | null) => (
    <>
      <ul>
        {planner.tasks
          .filter((task) => task.date === date)
          .sort(byTime)
          .map((task) => (
            <TaskItem key={task.id} planner={planner} task={task} draggable />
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
      <div className="page-head">
        <h1>
          {dayAndMonth(days[0] ?? day)} – {dayAndMonth(days[6] ?? day)}
        </h1>
        <WeekSwitch
          label="Эта неделя"
          onPrevious={() => openDay(addDays(day, -7))}
          onReset={() => openDay(today)}
          onNext={() => openDay(addDays(day, 7))}
        />
      </div>
      <div className="week">
        {days.map((d) => (
          <section
            key={d}
            className="week-day"
            aria-label={`${weekdayName(d)}, ${dayAndMonth(d)}`}
            data-today={d === today || undefined}
            {...column(d)}
          >
            <Link to={d === today ? '/' : `/?day=${d}`}>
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
      </p>
    </>
  );
}
