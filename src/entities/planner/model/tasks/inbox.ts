// Sorting out the inbox: order, filters and moving several tasks at once
import { weekOf } from '@/shared/lib/index.ts';
import { findProject } from '../work/projects.ts';
import { findTask } from './repeats.ts';
import { minutesOf, placeTask, type Place } from './schedule.ts';
import { tasksOfWeek, tasksOn } from '../planner.ts';
import type { Planner, Task } from '../types.ts';

export type InboxOrder = 'due' | 'age' | 'project';
export type InboxFilter = 'noProject' | 'due' | 'noLength';

const LAST = '\uffff';

const keyOf = (planner: Planner, task: Task, order: InboxOrder): string => {
  if (order === 'due')
    return task.due ? `${task.due.date} ${task.due.time ?? '99'}` : LAST;
  // Tasks from before the day was kept are older than all others.
  if (order === 'age') return task.created ?? '';
  return findProject(planner, task.project)?.name.toLowerCase() ?? LAST;
};

const FITS: Record<InboxFilter, (planner: Planner, task: Task) => boolean> = {
  noProject: (planner, task) => !findProject(planner, task.project),
  due: (_, task) => task.due !== undefined,
  noLength: (_, task) => task.minutes === undefined,
};

// A task has to pass every filter. Equal ones keep the order they were added in.
export const sortInbox = (
  planner: Planner,
  tasks: Task[],
  order: InboxOrder,
  filters: InboxFilter[] = [],
): Task[] =>
  tasks
    .filter((task) => filters.every((filter) => FITS[filter](planner, task)))
    .map((task) => ({ task, key: keyOf(planner, task, order) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(({ task }) => task);

// One change for all of them, so one undo takes it back.
export const placeTasks = (planner: Planner, ids: string[], place: Place) =>
  ids.reduce((next, id) => placeTask(next, id, place), planner);

export interface MovePreview {
  tasks: { task: Task; late: boolean }[]; // late: the deadline comes first
  planned: { count: number; minutes: number }; // open tasks already there
}

// What a move would do, before it is made
export function previewMove(
  planner: Planner,
  ids: string[],
  { date, week }: Place,
): MovePreview {
  const from = date ?? week;
  const there = (
    date
      ? tasksOn(planner, date)
      : week
        ? [
            ...tasksOfWeek(planner, week),
            ...weekOf(week).flatMap((day) => tasksOn(planner, day)),
          ]
        : []
  ).filter((task) => !task.done && !ids.includes(task.id));
  return {
    tasks: ids.flatMap((id) => {
      const task = findTask(planner, id);
      return task
        ? [{ task, late: Boolean(from && task.due && task.due.date < from) }]
        : [];
    }),
    planned: {
      count: there.length,
      minutes: there.reduce((sum, task) => sum + minutesOf(task), 0),
    },
  };
}
