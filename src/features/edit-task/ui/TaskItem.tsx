import type { PointerEvent } from 'react';
import {
  changePlanner,
  DIRECTIONS,
  findProject,
  findSkill,
  spanLabel,
  spanOf,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { CheckButton, color } from '@/shared/ui/index.ts';
import { editTask } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  moving?: boolean;
  onGrab?: (event: PointerEvent) => void;
}

// List row: the checkbox closes the task, a tap on the title opens it.
export function TaskItem({ planner, task, moving, onGrab }: Props) {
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
        </span>
      </button>
    </li>
  );
}
