import { Icon } from '@/shared/ui/index.ts';
import type { Place, Planner, Task } from '@/entities/planner/index.ts';
import { askToMove, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { dayAndMonth, mondayOf } from '@/shared/lib/index.ts';

interface Props {
  planner: Planner;
  tasks: Task[];
  now: Date;
  today: string;
  preview?: { id: string; select: (id: string) => void };
  // `next` is the task that takes its place in the list
  onMove: (task: Task, place: Place, next: Task | undefined) => void;
  onLeave: (next: Task | undefined) => void; // it is about to be moved elsewhere
}

// Tasks with buttons that sort them out in one press
export default function InboxList(props: Props) {
  const { planner, tasks, now, today, onMove, onLeave } = props;
  return (
    <ul className="inbox-list">
      {tasks.map((task, i) => {
        const next = tasks[i + 1] ?? tasks[i - 1];
        const move = (place: Place) => onMove(task, place, next);
        return (
          <TaskItem
            key={task.id}
            planner={planner}
            task={task}
            now={now}
            action={
              <>
                <TimerButton planner={planner} task={task} />
                {props.preview && (
                  <button
                    className="preview-time"
                    type="button"
                    aria-label={'Show times for ' + task.title}
                    title="Show available times"
                    aria-pressed={props.preview.id === task.id}
                    onClick={() => props.preview?.select(task.id)}
                  >
                    <Icon name="chevron-right" />
                  </button>
                )}
              </>
            }
            below={
              <>
                <button
                  type="button"
                  data-sort={task.id}
                  aria-label={`Today: ${task.title}`}
                  onClick={() => move({ date: today, time: null })}
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label={`This week: ${task.title}`}
                  onClick={() =>
                    move({ date: null, week: mondayOf(today), time: null })
                  }
                >
                  This week
                </button>
                <button
                  type="button"
                  aria-label={`Find time: ${task.title}`}
                  onClick={() =>
                    askToMove({ id: task.id, onMoved: () => onLeave(next) })
                  }
                >
                  Find time
                </button>
                <button
                  type="button"
                  aria-label={`${task.someday ? 'Back to the inbox' : 'Someday'}: ${task.title}`}
                  onClick={() =>
                    move({ date: null, time: null, someday: !task.someday })
                  }
                >
                  {task.someday ? 'To the inbox' : 'Someday'}
                </button>
                <span className="inbox-age">
                  {task.created
                    ? `Added ${dayAndMonth(task.created)}`
                    : 'Date unknown'}
                </span>
              </>
            }
          />
        );
      })}
    </ul>
  );
}
