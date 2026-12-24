import {
  changePlanner,
  DIRECTIONS,
  findSkill,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { CheckButton, color } from '@/shared/ui/index.ts';
import { editTask } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  draggable?: boolean;
}

// Строка списка: галочка закрывает дело, нажатие на название открывает его.
export function TaskItem({ planner, task, draggable }: Props) {
  const place =
    (task.step && findSkill(planner, task.step.skill)?.name) ??
    DIRECTIONS[task.dir].name;
  return (
    <li
      className="task tinted"
      style={color(DIRECTIONS[task.dir].color)}
      data-done={task.done || undefined}
      draggable={draggable}
      onDragStart={(event) => event.dataTransfer.setData('text/plain', task.id)}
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
          {[task.time, place].filter(Boolean).join(', ')}
        </span>
      </button>
    </li>
  );
}
