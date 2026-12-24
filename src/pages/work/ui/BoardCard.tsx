import type { KeyboardEvent, PointerEvent } from 'react';
import {
  DIRECTIONS,
  findProject,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import { startTracking } from '@/features/track-time/index.ts';
import { shortDate } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { cardColor } from '../model/cardColor.ts';

interface Props {
  planner: Planner;
  task: Task;
  today: string;
  column: string;
  moving: boolean;
  landing: boolean; // the dragged card lands above this one
  onGrab: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export default function BoardCard(props: Props) {
  const { planner, task, today } = props;
  const late = !task.done && task.date !== null && task.date < today;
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
          {task.date && (
            <em data-late={late || undefined}>
              {task.date === today ? 'сегодня' : shortDate(task.date)}
            </em>
          )}
        </span>
      </button>
      {!task.done && (
        <button
          type="button"
          className="icon-button"
          title="Засечь время"
          aria-label={`Засечь время: ${task.title}`}
          onClick={() =>
            startTracking({
              project: task.project ?? null,
              note: task.title,
              task: task.id,
            })
          }
        >
          <Icon name="play" />
        </button>
      )}
    </li>
  );
}
