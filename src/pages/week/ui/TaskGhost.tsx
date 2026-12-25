import { DIRECTIONS, minutesOf } from '@/entities/planner/index.ts';
import { whenLabel } from '@/features/edit-task/index.ts';
import { DragGhost } from '@/shared/ui/index.ts';
import type { DraggedTask } from '../model/useTaskDrag.ts';

export default function TaskGhost({ x, y, task, place }: DraggedTask) {
  return (
    <DragGhost
      x={x}
      y={y}
      tint={DIRECTIONS[task.dir].color}
      title={task.title}
      hint={
        place ? whenLabel({ minutes: minutesOf(task), ...place }) : 'not here'
      }
    />
  );
}
