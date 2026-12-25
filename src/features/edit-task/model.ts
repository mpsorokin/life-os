import {
  changeWithUndo,
  DEFAULT_MINUTES,
  minutesOf,
  placeTask,
  spanLabel,
  spanOf,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import { memoryValue, shortDate, weekLabel } from '@/shared/lib/index.ts';

// A task without an id is not saved yet.
export type TaskDraft = Omit<Task, 'id'> & { id?: string };

export const editedTask = memoryValue<TaskDraft | null>(null);

export const editTask = (draft: TaskDraft) => editedTask.set(draft);

// The length from the settings. A task without one takes an hour.
export function newTaskLength(): Pick<Task, 'minutes'> {
  const { taskMinutes } = calendarStore.get();
  return taskMinutes === DEFAULT_MINUTES ? {} : { minutes: taskMinutes };
}

export const newTask = (date: string | null, extra: Partial<TaskDraft> = {}) =>
  editedTask.set({
    title: '',
    date,
    time: null,
    dir: 'life',
    done: false,
    ...newTaskLength(),
    ...extra,
  });

// “Fri, 25 December, 19:00–20:15”
export function whenLabel(place: Place): string {
  if (!place.date)
    return place.week ? `week of ${weekLabel(place.week)}` : 'Inbox';
  const span = spanOf({
    ...place,
    id: '',
    title: '',
    dir: 'life',
    done: false,
  });
  return [shortDate(place.date), span && spanLabel(span)]
    .filter(Boolean)
    .join(', ');
}

// Puts a dragged task in its new place. The toast offers to undo it.
export function moveTask(task: Task, place: Place): void {
  const minutes = place.minutes ?? minutesOf(task);
  if (
    task.date === place.date &&
    task.week === place.week &&
    task.time === place.time &&
    minutesOf(task) === minutes
  )
    return;
  changeWithUndo(
    (planner) => placeTask(planner, task.id, place),
    `${task.title}: ${whenLabel({ ...place, minutes })}`,
  );
}
