import { Link } from 'react-router';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  changeWithUndo,
  planItem,
  plannedTask,
  type Place,
  type Plannable,
  type Planner,
} from '@/entities/planner/index.ts';
import { mondayOf, uid } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { editTask, newTask, whenLabel } from '../model.ts';
import './planButtons.css';

interface Props {
  planner: Planner;
  item: Plannable;
  today: string;
}

// Puts a step in the plan in one tap. If it is there already, the task is shown
// and the same buttons move it: a step never gets a second task.
export function PlanButtons({ planner, item, today }: Props) {
  const planned = plannedTask(planner, item.links);
  const places: [name: string, place: Place][] = [
    ['Today', { date: today, time: null }],
    ['This week', { date: null, week: mondayOf(today), time: null }],
  ];
  const isThere = ({ date, week }: Place) =>
    planned !== undefined &&
    planned.date === date &&
    (date !== null || planned.week === week);
  const to = planned?.date
    ? pathTo.day(planned.date, today)
    : planned?.week
      ? pathTo.week(planned.week, today)
      : PATHS.inbox;
  return (
    <div
      className="pills plan-buttons"
      role="group"
      aria-label={`${planned ? 'Move' : 'Plan'}: ${item.title}`}
    >
      {planned ? (
        <Link to={to}>
          <Icon name="calendar-days" />
          Planned: {whenLabel(planned)}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() =>
            changeWithUndo(
              (p) =>
                planItem(
                  p,
                  item,
                  { date: today, time: null },
                  { id: uid(), created: today },
                ),
              `${item.title}: ${whenLabel({ date: today, time: null })}`,
            )
          }
        >
          <Icon name="calendar-days" />
          Today
        </button>
      )}
      <details key={planned?.id ?? 'new'}>
        <summary>
          {planned ? 'Move' : 'More dates'}
          <Icon name="chevron-down" />
        </summary>
        <div className="plan-options">
          {planned && (
            <button type="button" onClick={() => editTask(planned)}>
              Edit task
            </button>
          )}
          {places
            .filter(
              ([, place]) => planned !== undefined || place.date !== today,
            )
            .filter(([, place]) => !isThere(place))
            .map(([name, place]) => (
              <button
                type="button"
                key={name}
                onClick={() =>
                  changeWithUndo(
                    (p) =>
                      planItem(p, item, place, { id: uid(), created: today }),
                    `${planned?.title ?? item.title}: ${whenLabel(place)}`,
                  )
                }
              >
                {name}
              </button>
            ))}
          <button
            type="button"
            onClick={() =>
              planned
                ? editTask({ ...planned, date: planned.date ?? today })
                : newTask(today, {
                    title: item.title,
                    dir: item.dir,
                    ...item.links,
                  })
            }
          >
            Choose date
          </button>
        </div>
      </details>
    </div>
  );
}
