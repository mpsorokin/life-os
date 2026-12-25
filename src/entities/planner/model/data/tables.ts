// Tables for a spreadsheet. They are only for reading: a planner is restored from
// a backup.
import {
  addDays,
  clockOf,
  mondayOf,
  toDay,
  type Cell,
} from '@/shared/lib/index.ts';
import { stageOf } from '../work/board.ts';
import { tasksOfWeek, tasksOn } from '../planner.ts';
import { findProject } from '../work/projects.ts';
import { minutesOf } from '../tasks/schedule.ts';
import type { Planner, Task } from '../types.ts';

const STAGES = { todo: 'To do', doing: 'In progress', done: 'Done' };

const datesBetween = (from: string, to: string, step: number) => {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, step)) days.push(day);
  return days;
};

// Tasks of the days and of the weeks that touch the period. `doneAt` comes from
// the history: a task done before it began has no time.
export function tasksTable(
  planner: Planner,
  from: string,
  to: string,
  doneAt: Map<string, number>,
): Cell[][] {
  const row = (task: Task): Cell[] => {
    const at = task.done ? doneAt.get(task.id) : undefined;
    return [
      task.id,
      task.title,
      task.date,
      task.week ?? null,
      task.time && `${task.time}${task.night ? ' the next day' : ''}`,
      task.due
        ? [task.due.date, task.due.time].filter(Boolean).join(' ')
        : null,
      findProject(planner, task.project)?.name ?? null,
      STAGES[stageOf(task)],
      minutesOf(task),
      at === undefined ? null : `${toDay(at)} ${clockOf(at)}`,
    ];
  };
  return [
    [
      'ID',
      'Task',
      'Day',
      'Week of',
      'Time',
      'Deadline',
      'Project',
      'Status',
      'Planned minutes',
      'Done at',
    ],
    ...datesBetween(mondayOf(from), to, 7)
      .flatMap((monday) => tasksOfWeek(planner, monday))
      .map(row),
    ...datesBetween(from, to, 1)
      .flatMap((day) => tasksOn(planner, day))
      .map(row),
  ];
}

// A row for every set that was done. A weight that was not written down is empty, one
// that is not to be compared yet is marked.
export const workoutsTable = (
  planner: Planner,
  from: string,
  to: string,
): Cell[][] => [
  [
    'Date',
    'Workout',
    'Exercise',
    'Set',
    'Reps',
    'Load (kg)',
    'Workout ID',
    'Set ID',
    'Exercise ID',
    'Load not clear',
  ],
  ...planner.workouts
    .filter(({ done, date }) => done && date >= from && date <= to)
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap(({ id: workout, date, name, items }) =>
      items.flatMap(({ exerciseId, exercise, sets, loadUnclear }) =>
        sets.flatMap(({ id, reps, loadKg, completed }, i): Cell[][] =>
          completed
            ? [
                [
                  ...[date, name, exercise, i + 1, reps, loadKg],
                  ...[workout, id, exerciseId, loadUnclear ? 'yes' : null],
                ],
              ]
            : [],
        ),
      ),
    ),
];
