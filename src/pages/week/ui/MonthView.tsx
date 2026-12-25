import { Link } from 'react-router';
import { deadlinesOn, DIRECTIONS, tasksOn } from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import {
  counted,
  dayAndMonth,
  dayLink,
  fromDay,
  monthWeeks,
  WEEKDAY_LABELS,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { placeOnDay, useTaskDrag } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';
import './month.css';

const SHOWN = 3;

export default function MonthView({ planner, day, today }: ViewProps) {
  const { dragged, drag } = useTaskDrag();
  return (
    <>
      <div className="plan-month">
        {WEEKDAY_LABELS.map((label) => (
          <small key={label}>{label}</small>
        ))}
        {monthWeeks(day)
          .flat()
          .map((date) => {
            const planned = tasksOn(planner, date);
            const tasks = [...planned, ...deadlinesOn(planner, date)];
            const hidden = tasks.length - SHOWN;
            return (
              <div
                key={date}
                className="plan-day"
                data-drop={date}
                data-today={date === today || undefined}
                data-other={date.slice(0, 7) !== day.slice(0, 7) || undefined}
                data-over={dragged?.place?.date === date || undefined}
              >
                {/* The link covers the whole cell, tasks lie above it */}
                <Link
                  to={dayLink(date, today)}
                  draggable={false}
                  aria-label={`${dayAndMonth(date)}, ${counted(tasks.length, 'task')}`}
                >
                  <b>{fromDay(date).getDate()}</b>
                </Link>
                {tasks.slice(0, SHOWN).map((task) => (
                  <button
                    type="button"
                    key={task.id}
                    className="plan-task tinted"
                    style={color(DIRECTIONS[task.dir].color)}
                    title={task.title}
                    data-drag=""
                    data-done={task.done || undefined}
                    data-moving={dragged?.task.id === task.id || undefined}
                    onPointerDown={(event) =>
                      drag(event, task, placeOnDay(task))
                    }
                    onClick={() => editTask(task)}
                  >
                    {planned.includes(task) ? (
                      task.time && <small>{task.time}</small>
                    ) : (
                      <i role="img" aria-label="Deadline:">
                        <Icon name="flag" />
                      </i>
                    )}
                    {task.title}
                  </button>
                ))}
                {hidden > 0 && <span className="plan-more">{hidden} more</span>}
                <span className="plan-bars" aria-hidden="true">
                  {tasks.slice(0, SHOWN).map((task) => (
                    <i
                      key={task.id}
                      className="tinted"
                      style={color(DIRECTIONS[task.dir].color)}
                    />
                  ))}
                </span>
              </div>
            );
          })}
      </div>
      <p className="muted week-tip">
        Tap a day to open it. On a wide screen you can drag tasks between days.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
