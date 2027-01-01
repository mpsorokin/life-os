import type { PointerEvent, ReactNode } from 'react';
import {
  changePlanner,
  changeWithUndo,
  DIRECTIONS,
  findProject,
  findSkill,
  spanOf,
  spanOn,
  startOn,
  TaskMarks,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { CheckButton, color } from '@/shared/ui/index.ts';
import { editTask } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  action?: ReactNode; // a button at the end of the row
  below?: ReactNode; // a line of its own under the title
  schedule?: boolean;
  isNext?: boolean; // the nearest one of today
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
  const span = spanOf(task);
  const day = task.date ?? '';
  const when =
    span && (task.minutes ? spanOn(day, span) : startOn(day, span.start));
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
      {props.schedule && (
        <span className="task-when" aria-hidden="true">
          {when?.replace('–', ' – ') ?? 'Anytime'}
        </span>
      )}
      <CheckButton checked={task.done} label={task.title} onToggle={toggle} />
      <button
        type="button"
        className="task-title"
        onClick={() => editTask(task)}
      >
        <b className="row-title">{task.title}</b>
        <span className="row-note">
          <i className="dot" />
          {props.isNext && <strong>Next</strong>}
          {when && <span className="task-hour">{when}, </span>}
          {place}
          <TaskMarks planner={planner} task={task} now={now} />
        </span>
      </button>
      {props.action}
      {props.below && <div className="pills task-below">{props.below}</div>}
    </li>
  );
}
