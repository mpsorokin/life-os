import { DIRECTIONS, minutesOf } from '@/entities/planner/index.ts';
import { whenLabel } from '@/features/edit-task/index.ts';
import { DragGhost } from '@/shared/ui/index.ts';
import type { Dragged } from '../model/useTaskDrag.ts';

export default function TaskGhost({ x, y, task, place }: Dragged) {
  return (
    <DragGhost
      x={x}
      y={y}
      tint={DIRECTIONS[task.dir].color}
      title={task.title}
      hint={
        place
          ? whenLabel({ minutes: minutesOf(task), ...place })
          : 'сюда нельзя'
      }
    />
  );
}
