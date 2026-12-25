// Workouts in the plan. A planned one is a task with `training`: Planner moves it like
// any other task, and what was really done is a workout that knows its task.
import { addDays, mondayOf, weekdayOf } from '@/shared/lib/index.ts';
import { tasksOfWeek, tasksOn } from '../planner.ts';
import { findTask } from '../tasks/repeats.ts';
import { beginWorkout, newWorkout } from './gym.ts';
import { findWorkoutTemplate, instantiateWorkout } from './workoutTemplates.ts';
import type { Planner, Task, Workout } from '../types.ts';

const AHEAD = 28; // days to look for the next one
const BACK = 7; // and for those that were missed

// One that goes on, or was finished on the day of the plan or later, is no longer to be
// started, even if it has not reached the result the task waits for. A task that was
// moved to a later day after that is planned anew.
const isTaken = ({ workouts }: Planner, { id, date, week }: Task) =>
  workouts.some(
    (w) => w.taskId === id && (!w.done || w.date >= (date ?? week ?? '')),
  );

const waiting = (planner: Planner, tasks: Task[]) =>
  tasks.filter(
    (task) => task.training && !task.done && !isTaken(planner, task),
  );

// Planned workouts of a day that are still to be done
export const trainingsOn = (planner: Planner, day: string) =>
  waiting(planner, tasksOn(planner, day));

export interface PlannedTraining {
  task: Task;
  day: string | null; // null: any day of this week
}

// The nearest one. That for the whole week comes after those with a day in it.
export function nextTraining(
  planner: Planner,
  today: string,
): PlannedTraining | null {
  for (let i = 0; i < AHEAD; i++) {
    const day = addDays(today, i);
    const [task] = trainingsOn(planner, day);
    if (task) return { task, day };
    if (i < 7 && weekdayOf(day) === 7) {
      const [ofWeek] = waiting(planner, tasksOfWeek(planner, day));
      if (ofWeek) return { task: ofWeek, day: null };
    }
  }
  return null;
}

// Planned for the last days and never started, the latest first. They are only offered
// to be moved or skipped: a plan is no result.
export const missedTrainings = (planner: Planner, today: string): Task[] => [
  ...Array.from({ length: BACK }, (_, i) =>
    trainingsOn(planner, addDays(today, -1 - i)),
  ).flat(),
  ...waiting(planner, tasksOfWeek(planner, addDays(mondayOf(today), -7))),
];

export const isTemplateLost = (planner: Planner, { training }: Task) =>
  training?.template !== undefined &&
  !findWorkoutTemplate(planner, training.template);

// Starts the workout a task plans, on the day it really begins. `instead` takes the
// place of the template: an id, or null for none. While another workout goes on nothing
// starts, so a second tap leads to the same one.
export function startPlanned(
  planner: Planner,
  taskId: string,
  id: string,
  day: string,
  startedAt: number,
  newId: () => string,
  instead?: string | null,
): Planner {
  const task = findTask(planner, taskId);
  if (!task || task.done) return planner;
  const chosen = instead === undefined ? task.training?.template : instead;
  const template = chosen ? findWorkoutTemplate(planner, chosen) : undefined;
  const workout = template
    ? instantiateWorkout(template, id, day, planner, newId)
    : { ...newWorkout(planner, id, day), name: task.title };
  return beginWorkout(planner, { ...workout, taskId }, startedAt);
}

// What a workout may close when it is finished: the task it was planned as, and the
// open ones of the gym on its day. Which one it is, is for the user to say.
export function tasksToClose(planner: Planner, workout: Workout): Task[] {
  const own = workout.taskId ? findTask(planner, workout.taskId) : undefined;
  return [
    ...(own ? [own] : []),
    ...tasksOn(planner, workout.date).filter(
      ({ id, dir, done }) => dir === 'gym' && !done && id !== own?.id,
    ),
  ];
}
