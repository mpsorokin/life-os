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
  return (
    <div
      className="pills plan-buttons"
      role="group"
      aria-label={`${planned ? 'Move' : 'Plan'}: ${item.title}`}
    >
      {planned && (
        <button type="button" onClick={() => editTask(planned)}>
          <Icon name="calendar-days" />
          Planned: {whenLabel(planned)}
        </button>
      )}
      {places
        .filter(([, place]) => !isThere(place))
        .map(([name, place]) => (
          <button
            type="button"
            key={name}
            onClick={() =>
              changeWithUndo(
                (p) => planItem(p, item, place, { id: uid(), created: today }),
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
  );
}
