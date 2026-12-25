import type { Planner, Task } from '@/entities/planner/index.ts';
import { TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';

interface Props {
  planner: Planner;
  tasks: Task[];
  now: Date;
}

export default function TaskList({ planner, tasks, now }: Props) {
  return (
    <ul className="today-tasks">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          planner={planner}
          task={task}
          now={now}
          action={<TimerButton planner={planner} task={task} />}
        />
      ))}
    </ul>
  );
}
