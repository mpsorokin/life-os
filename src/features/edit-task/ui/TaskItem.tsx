import type { PointerEvent, ReactNode } from 'react';
import {
  changePlanner,
  DIRECTIONS,
  dueLabel,
  findProject,
  findSkill,
  isOverdueTask,
  repeatOf,
  spanLabel,
  spanOf,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { CheckButton, color, Icon } from '@/shared/ui/index.ts';
import { editTask } from '../model.ts';

// An en space: it stays at the end of the line if what follows wraps.
const GAP = '\u2002';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  action?: ReactNode; // a button at the end of the row
  moving?: boolean;
  onGrab?: (event: PointerEvent) => void;
}

// List row: the checkbox closes the task, a tap on the title opens it.
export function TaskItem(props: Props) {
  const { planner, task, moving, onGrab } = props;
  const place =
    (task.step && findSkill(planner, task.step.skill)?.name) ??
    findProject(planner, task.project)?.name ??
    DIRECTIONS[task.dir].name;
  const span = task.minutes ? spanOf(task) : null;
  return (
    <li
      className="task tinted"
      style={color(DIRECTIONS[task.dir].color)}
      data-done={task.done || undefined}
      data-moving={moving || undefined}
      data-drag={onGrab ? '' : undefined}
      onPointerDown={onGrab}
    >
      <CheckButton
        checked={task.done}
        label={task.title}
        onToggle={() => changePlanner((p) => toggleTask(p, task.id))}
      />
      <button
        type="button"
        className="task-title"
        onClick={() => editTask(task)}
      >
        <b>{task.title}</b>
        <span>
          <i className="dot" />
          {[span ? spanLabel(span) : task.time, place]
            .filter(Boolean)
            .join(', ')}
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
              <em data-late={isOverdueTask(task, props.now) || undefined}>
                {dueLabel(task.due)}
              </em>
            </>
          )}
        </span>
      </button>
      {props.action}
    </li>
  );
}
