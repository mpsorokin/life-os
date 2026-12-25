import {
  changeWithUndo,
  DEFAULT_MINUTES,
  minutesOf,
  placeTask,
  placeTasks,
  spanLabel,
  spanOf,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import {
  counted,
  memoryValue,
  shortDate,
  weekLabel,
} from '@/shared/lib/index.ts';

// A task without an id is not saved yet.
export type TaskDraft = Omit<Task, 'id'> & { id?: string };

export const editedTask = memoryValue<TaskDraft | null>(null);

export const editTask = (draft: TaskDraft) => editedTask.set(draft);

// The length from the settings, for a task that gets a time. Without a time the
// length stays unknown: the inbox can show what is not estimated yet.
export function newTaskLength(time: string | null): Pick<Task, 'minutes'> {
  const { taskMinutes } = calendarStore.get();
  return time === null || taskMinutes === DEFAULT_MINUTES
    ? {}
    : { minutes: taskMinutes };
}

// How long a task without a time takes once it is dropped on the hours
export const lengthOnGrid = (task: Task) =>
  task.minutes ?? calendarStore.get().taskMinutes;

export const newTask = (date: string | null, extra: Partial<TaskDraft> = {}) =>
  editedTask.set({
    title: '',
    date,
    time: null,
    dir: 'life',
    done: false,
    ...newTaskLength(extra.time ?? null),
    ...extra,
  });

// Opens a task from the inbox with a day filled in. Nothing changes until Save.
export const scheduleTask = (task: Task, day: string) =>
  editedTask.set({ ...task, date: day, someday: undefined });

/* Quick entry with a text from elsewhere, such as a piece of a note */

interface QuickDraft {
  text: string;
  onCancel?: () => void; // where the focus goes back to
}
// Each request is a new object, so the same text can be sent twice.
export const quickDraft = memoryValue<QuickDraft | null>(null);

export const quickAdd = (text: string, onCancel?: () => void) =>
  quickDraft.set({ text: text.trim().replace(/\s+/g, ' '), onCancel });

// “Fri, 25 December, 19:00–20:15”
export function whenLabel(place: Place): string {
  if (!place.date) {
    if (place.week) return `week of ${weekLabel(place.week)}`;
    return place.someday ? 'Someday' : 'Inbox';
  }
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
    Boolean(task.someday) === Boolean(place.someday) &&
    task.time === place.time &&
    minutesOf(task) === minutes
  )
    return;
  changeWithUndo(
    (planner) => placeTask(planner, task.id, place),
    `${task.title}: ${whenLabel({ ...place, minutes })}`,
  );
}

// Moves several tasks at once. One undo takes all of them back.
export const moveTasks = (ids: string[], place: Place): void =>
  changeWithUndo(
    (planner) => placeTasks(planner, ids, place),
    `${counted(ids.length, 'task')}: ${whenLabel(place)}`,
  );
