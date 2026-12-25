import type { PointerEvent, ReactNode } from 'react';
import {
  changePlanner,
  changeWithUndo,
  DIRECTIONS,
  findProject,
  findSkill,
  spanLabel,
  spanOf,
  TaskMarks,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { timeLabel } from '@/shared/lib/index.ts';
import { CheckButton, color } from '@/shared/ui/index.ts';
import { editTask } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  action?: ReactNode; // a button at the end of the row
  below?: ReactNode; // a line of its own under the title
  moving?: boolean;
  onGrab?: (event: PointerEvent) => void;
}

// List row: the checkbox closes the task, a tap on the title opens it.
export function TaskItem(props: Props) {
  const { planner, task, now, moving, onGrab } = props;
  const place =
    (task.step && findSkill(planner, task.step.skill)?.name) ??
    findProject(planner, task.project)?.name ??
    DIRECTIONS[task.dir].name;
  const span = task.minutes ? spanOf(task) : null;
  const toggle = () => {
    const change = (p: Planner) => toggleTask(p, task.id);
    // A done task leaves the inbox at once, so there has to be a way back.
    if (task.done || task.date || task.week) changePlanner(change);
    else changeWithUndo(change, `Done: ${task.title}`);
  };
  return (
    <li
      className="task tinted"
      style={color(DIRECTIONS[task.dir].color)}
      data-done={task.done || undefined}
      data-moving={moving || undefined}
      data-drag={onGrab ? '' : undefined}
      onPointerDown={onGrab}
    >
      <CheckButton checked={task.done} label={task.title} onToggle={toggle} />
      <button
        type="button"
        className="task-title"
        onClick={() => editTask(task)}
      >
        <b>{task.title}</b>
        <span>
          <i className="dot" />
          {[span ? spanLabel(span) : task.time && timeLabel(task.time), place]
            .filter(Boolean)
            .join(', ')}
          <TaskMarks planner={planner} task={task} now={now} />
        </span>
      </button>
      {props.action}
      {props.below && <div className="task-below">{props.below}</div>}
    </li>
  );
}
