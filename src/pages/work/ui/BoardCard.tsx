import type { KeyboardEvent, PointerEvent } from 'react';
import {
  DIRECTIONS,
  findProject,
  GAP,
  TaskMarks,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { mondayOf, planDay, shortDate, weekLabel } from '@/shared/lib/index.ts';
import { color, IconButton } from '@/shared/ui/index.ts';
import { cardColor } from '../model/cardColor.ts';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  column: string;
  moving: boolean;
  landing: boolean; // the dragged card lands above this one
  onGrab: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onMenu: () => void;
}

export default function BoardCard(props: Props) {
  const { planner, task, now } = props;
  const today = planDay(now);
  const { date, week } = task;
  const late =
    !task.done &&
    (date ? date < today : week !== undefined && week < mondayOf(today));
  const when = date
    ? date === today
      ? 'today'
      : shortDate(date)
    : week && (week === mondayOf(today) ? 'this week' : weekLabel(week));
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
        onClick={() => editTask({ ...task, onBoard: true })}
        onKeyDown={props.onKeyDown}
      >
        <b className="row-title">{task.title}</b>
        <span className="row-note">
          <i className="dot" />
          {findProject(planner, task.project)?.name ??
            DIRECTIONS[task.dir].name}
          {when && (
            <>
              {GAP}
              <em data-late={late || undefined}>{when}</em>
            </>
          )}
          <TaskMarks planner={planner} task={task} now={now} />
        </span>
      </button>
      <TimerButton planner={planner} task={task} />
      <IconButton
        icon="ellipsis"
        className="board-more"
        label={`Move: ${task.title}`}
        title="Move"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus(); // Safari does not
          props.onMenu();
        }}
      />
    </li>
  );
}
