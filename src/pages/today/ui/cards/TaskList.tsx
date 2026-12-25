import type { CalendarEvent, Planner, Task } from '@/entities/planner/index.ts';
import { EventItem, MoveButton, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';

interface Props {
  planner: Planner;
  tasks: Task[];
  now: Date;
  events?: { day: string; list: CalendarEvent[] }; // above the tasks
}

export default function TaskList({ planner, tasks, now, events }: Props) {
  return (
    <ul className="today-tasks">
      {events?.list.map((event) => (
        <EventItem
          key={event.id}
          planner={planner}
          event={event}
          day={events.day}
        />
      ))}
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          planner={planner}
          task={task}
          now={now}
          action={
            <>
              <MoveButton task={task} />
              <TimerButton planner={planner} task={task} />
            </>
          }
        />
      ))}
    </ul>
  );
}
