import type { PointerEvent } from 'react';
import { DIRECTIONS, type Task } from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import { color } from '@/shared/ui/index.ts';
import type { RibbonMode } from '../model/useRibbonDrag.ts';

interface Props {
  tasks: Task[];
  over: boolean; // a task dropped now loses its time
  movingId: string | undefined;
  onGrab: (event: PointerEvent, task: Task, mode: RibbonMode) => void;
}

// Tasks of the day without a time, under the ribbon
export default function RibbonTray(props: Props) {
  const { tasks, over, movingId, onGrab } = props;
  return (
    <div className="ribbon-tray" data-over={over || undefined}>
      <span>No time</span>
      {tasks.map((task) => (
        <button
          type="button"
          key={task.id}
          className="ribbon-chip tinted"
          style={color(DIRECTIONS[task.dir].color)}
          data-drag=""
          data-moving={movingId === task.id || undefined}
          onPointerDown={(event) => onGrab(event, task, 'move')}
          onClick={() => editTask(task)}
        >
          <i className="dot" />
          {task.title}
        </button>
      ))}
      <p id="ribbon-help">
        Drag a task to change its time and its edge to change its length. On the
        keyboard: arrows and Shift with arrows. Events change in their form.
      </p>
    </div>
  );
}
