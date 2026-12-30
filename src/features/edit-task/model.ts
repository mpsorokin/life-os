import {
  changeWithUndo,
  courseMinutes,
  DEFAULT_MINUTES,
  minutesOf,
  placeTask,
  placeTasks,
  spanLabel,
  spanOf,
  timeAfter,
  type CalendarEvent,
  type Draft,
  type EventKind,
  type Place,
  type RepeatRule,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import {
  addDays,
  counted,
  dayAndMonth,
  memoryValue,
  shortDate,
  weekLabel,
} from '@/shared/lib/index.ts';
import type { IconName } from '@/shared/ui/index.ts';

export type TaskDraft = Draft<Task>;

// What the form is opened with
export interface TaskRequest extends TaskDraft {
  rule?: RepeatRule; // how a new task repeats
  onBoard?: boolean; // opened from the board, so its column can be chosen
  onSaved?: () => void;
  isMoving?: boolean; // comes from the ways to move it, so they are not offered again
}

export const editedTask = memoryValue<TaskRequest | null>(null);

export const editTask = (draft: TaskRequest) => editedTask.set(draft);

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

// A lesson of the course says how long it takes.
function lessonLength(step: Task['step']): Pick<Task, 'minutes'> {
  const minutes = step && courseMinutes(step.step);
  return minutes ? { minutes } : {};
}

export const newTask = (
  date: string | null,
  extra: Partial<TaskRequest> = {},
) =>
  editedTask.set({
    title: '',
    date,
    time: null,
    dir: 'life',
    done: false,
    ...newTaskLength(extra.time ?? null),
    ...lessonLength(extra.step),
    ...extra,
  });

// Opens a task with what was chosen while looking for a time for it. Nothing changes
// until Save.
export const scheduleTask = (
  task: Task,
  chosen: { date: string; minutes: number | undefined },
) => editedTask.set({ ...task, ...chosen, someday: undefined, isMoving: true });

// Lengths to choose from
export const LENGTHS = [15, 30, 45, 60, 75, 90, 120, 180, 240];

/* Moving to another time */

export interface MoveRequest {
  id: string; // of the task, an occurrence of a repeat too
  onMoved?: () => void;
}

export const movedTask = memoryValue<MoveRequest | null>(null);

export const askToMove = (request: MoveRequest) => movedTask.set(request);

/* Events, blocks and reminders */

// The time may still be empty in a new one.
export type EventDraft = Draft<CalendarEvent>;

export const editedEvent = memoryValue<EventDraft | null>(null);

export const editEvent = (draft: EventDraft) => editedEvent.set(draft);

export const EVENT_ICONS: Record<EventKind, IconName> = {
  event: 'calendar',
  block: 'clock',
  reminder: 'bell',
};

// What a task and an event have in common: it stays when one turns into the other
// before it is added.
export type Common = Pick<Task, 'title' | 'dir' | 'project'> & {
  date: string;
  time: string;
};

export const newEvent = (kind: EventKind, common: Common) => {
  const { date, time } = common;
  const { taskMinutes } = calendarStore.get();
  editedEvent.set({
    ...common,
    kind,
    end:
      kind === 'reminder'
        ? null
        : time
          ? timeAfter(date, time, taskMinutes)
          : { date, time: '' },
  });
};

/* Quick entry with a text from elsewhere, such as a piece of a note */

interface QuickDraft {
  text: string;
  onCancel?: () => void; // where the focus goes back to
}
// Each request is a new object, so the same text can be sent twice.
export const quickDraft = memoryValue<QuickDraft | null>(null);

export const quickAdd = (text: string, onCancel?: () => void) =>
  quickDraft.set({ text: text.trim().replace(/\s+/g, ' '), onCancel });

// “Fri, 25 December, 19:00–20:15”. After midnight the date is the real one:
// “Sat, 26 December, 00:30–01:15, in the plan of 25 December”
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
  const { date, night } = place;
  return [
    shortDate(night ? addDays(date, 1) : date),
    span && spanLabel(span),
    night && `in the plan of ${dayAndMonth(date)}`,
  ]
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
    Boolean(task.night) === Boolean(place.night) &&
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
