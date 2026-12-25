import type { KeyboardEvent, PointerEvent } from 'react';
import {
  DIRECTIONS,
  dueLabel,
  findProject,
  isOverdueTask,
  repeatOf,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { mondayOf, shortDate, toDay, weekLabel } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { cardColor } from '../model/cardColor.ts';

// An en space: it stays at the end of the line if what follows wraps.
const GAP = '\u2002';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  column: string;
  moving: boolean;
  landing: boolean; // the dragged card lands above this one
  onGrab: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export default function BoardCard(props: Props) {
  const { planner, task, now } = props;
  const today = toDay(now);
  const { date, week } = task;
  const late =
    !task.done &&
    (date ? date < today : week !== undefined && week < mondayOf(today));
  const when = date
    ? date === today
      ? 'сегодня'
      : shortDate(date)
    : week && (week === mondayOf(today) ? 'на этой неделе' : weekLabel(week));
  return (
    <li
      className="board-card tinted"
      style={color(cardColor(planner, task))}
      data-card={task.id}
      data-done={task.done || undefined}
      data-moving={props.moving || undefined}
      data-landing={props.landing || undefined}
      data-drag=""
      onPointerDown={props.onGrab}
    >
      <button
        type="button"
        className="board-title"
        aria-label={`${task.title}, ${props.column}`}
        aria-describedby="board-help"
        onClick={() => editTask(task)}
        onKeyDown={props.onKeyDown}
      >
        <b>{task.title}</b>
        <span>
          <i className="dot" />
          {findProject(planner, task.project)?.name ??
            DIRECTIONS[task.dir].name}
          {when && (
            <>
              {GAP}
              <em data-late={late || undefined}>{when}</em>
            </>
          )}
          {repeatOf(planner, task.id) && (
            <>
              {GAP}
              <i role="img" aria-label="повторяется">
                <Icon name="repeat" />
              </i>
            </>
          )}
          {task.due && (
            <>
              {GAP}
              <em data-late={isOverdueTask(task, now) || undefined}>
                {dueLabel(task.due)}
              </em>
            </>
          )}
        </span>
      </button>
      <TimerButton planner={planner} task={task} />
    </li>
  );
}
