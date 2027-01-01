import {
  eventSpan,
  spanOf,
  type CalendarEvent,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { EventItem, MoveButton, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';

export interface TaskListProps {
  planner: Planner;
  tasks: Task[];
  now: Date;
  nextId?: string; // the nearest one
  events?: { day: string; list: CalendarEvent[] };
}

export default function TaskList(props: TaskListProps) {
  const { planner, tasks, now, nextId, events } = props;
  // Keep the task order (including completed tasks at the end). Interleave
  // calendar events without giving them a checkbox or counting them as tasks.
  const rows = tasks.map((task) => ({
    start: task.done ? Infinity : (spanOf(task)?.start ?? Infinity),
    node: (
      <TaskItem
        schedule
        key={task.id}
        planner={planner}
        task={task}
        now={now}
        isNext={task.id === nextId}
        action={
          <>
            <MoveButton task={task} />
            <TimerButton planner={planner} task={task} />
          </>
        }
      />
    ),
  }));
  if (events) {
    for (const event of events.list) {
      const { start } = eventSpan(event, events.day);
      const index = rows.findIndex((row) => row.start > start);
      rows.splice(index < 0 ? rows.length : index, 0, {
        start,
        node: (
          <EventItem
            key={'event-' + event.id}
            planner={planner}
            event={event}
            day={events.day}
          />
        ),
      });
    }
  }
  return <ul className="today-tasks">{rows.map((row) => row.node)}</ul>;
}
