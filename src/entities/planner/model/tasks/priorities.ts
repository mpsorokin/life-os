// The top three of a week: links to tasks of the plan, in the order of importance.
// The tasks themselves are never copied.
import { mondayOf, weekOf } from '@/shared/lib/index.ts';
import { goalShare } from '../growth/goals.ts';
import { inboxTasks, saveTask, tasksOfWeek, tasksOn } from '../planner.ts';
import { findTask } from './repeats.ts';
import { placeTask } from './schedule.ts';
import { statusOf } from '../growth/skills.ts';
import type { Planner, Task } from '../types.ts';

export const MAX_PRIORITIES = 3;

// Monday of the week a task is planned for, null: it is not planned
export const weekOfTask = (task: Pick<Task, 'date' | 'week'>) =>
  task.date ? mondayOf(task.date) : (task.week ?? null);

// Deleted tasks and occurrences leave no trace here.
export const prioritiesOf = (planner: Planner, monday: string): Task[] =>
  (planner.priorities[monday] ?? []).flatMap(
    (id) => findTask(planner, id) ?? [],
  );

// The task was moved out of the week after it was chosen.
export const isMovedOut = (task: Task, monday: string) =>
  weekOfTask(task) !== monday;

// Counted from what was chosen, be it one task or three. What was moved out of the
// week is not a result of this week.
export function priorityTotal(planner: Planner, monday: string) {
  const tasks = prioritiesOf(planner, monday);
  return {
    done: tasks.filter((task) => task.done && !isMovedOut(task, monday)).length,
    total: tasks.length,
  };
}

const setPriorities = (planner: Planner, monday: string, ids: string[]) => ({
  ...planner,
  priorities: { ...planner.priorities, [monday]: ids },
});

const idsOf = (planner: Planner, monday: string) =>
  prioritiesOf(planner, monday).map(({ id }) => id);

// Adds a task to the top three or puts it in the place of another one. A task from
// elsewhere is planned for the week, its project, step and deadline stay. Without
// a free place nothing changes.
export function pinTask(
  planner: Planner,
  monday: string,
  id: string,
  instead?: string,
): Planner {
  const task = findTask(planner, id);
  const ids = idsOf(planner, monday);
  if (!task || ids.includes(id)) return planner;
  const next = ids.includes(instead ?? '')
    ? ids.map((other) => (other === instead ? id : other))
    : [...ids, id];
  if (next.length > MAX_PRIORITIES) return planner;
  const placed = isMovedOut(task, monday)
    ? placeTask(planner, id, { date: null, week: monday, time: null })
    : planner;
  return setPriorities(placed, monday, next);
}

// The task itself stays in the plan.
export const unpinTask = (planner: Planner, monday: string, id: string) =>
  setPriorities(
    planner,
    monday,
    idsOf(planner, monday).filter((other) => other !== id),
  );

export function raisePriority(planner: Planner, monday: string, id: string) {
  const ids = idsOf(planner, monday);
  const at = ids.indexOf(id);
  const above = ids[at - 1];
  if (above === undefined) return planner;
  return setPriorities(
    planner,
    monday,
    ids.map((other, i) => (i === at - 1 ? id : i === at ? above : other)),
  );
}

// Whether the week a task was moved to has a place for it
export function canFollow(planner: Planner, task: Task): boolean {
  const week = weekOfTask(task);
  if (!week) return false;
  const ids = idsOf(planner, week);
  return !ids.includes(task.id) && ids.length < MAX_PRIORITIES;
}

// Pins a moved task in its new week. A past week keeps it as a record of what was
// chosen, the current and the next ones free the place.
export function followTask(
  planner: Planner,
  monday: string,
  id: string,
  today: string,
): Planner {
  const task = findTask(planner, id);
  const week = task && weekOfTask(task);
  if (!week || !canFollow(planner, task)) return planner;
  const pinned = pinTask(planner, week, id);
  return monday < mondayOf(today) ? pinned : unpinTask(pinned, monday, id);
}

/* Choosing */

export interface StepLink {
  kind: 'goal' | 'skill';
  owner: string;
  step: string;
}

const isLinked = (task: Task, { kind, owner, step }: StepLink) =>
  kind === 'goal'
    ? task.goal?.goal === owner && task.goal.step === step
    : task.step?.skill === owner && task.step.step === step;

const taskOfStep = (planner: Planner, link: StepLink) =>
  planner.tasks.find((task) => !task.done && isLinked(task, link));

// Pins the open task of a step. If there is none, one is made for the week.
export function pinStep(
  planner: Planner,
  monday: string,
  link: StepLink,
  made: { id: string; created: string },
  instead?: string,
): Planner {
  const known = taskOfStep(planner, link);
  if (known) return pinTask(planner, monday, known.id, instead);
  const { kind, owner, step } = link;
  const tree = planner.trees.find(({ skills }) =>
    skills.some(({ id }) => id === owner),
  );
  const steps =
    kind === 'goal'
      ? planner.goals.find(({ id }) => id === owner)?.steps
      : tree?.skills.find(({ id }) => id === owner)?.steps;
  const text = steps?.find(({ id }) => id === step)?.text;
  if (text === undefined) return planner;
  const task: Task = {
    ...made,
    title: text,
    date: null,
    week: monday,
    time: null,
    dir: (kind === 'skill' && tree?.dir) || 'life',
    done: false,
    ...(kind === 'goal'
      ? { goal: { goal: owner, step } }
      : { step: { skill: owner, step } }),
  };
  const pinned = pinTask(saveTask(planner, task), monday, task.id, instead);
  // No place for it: no task either
  return idsOf(pinned, monday).includes(task.id) ? pinned : planner;
}

export type Candidate = { id: string; title: string } & (
  | { kind: 'task'; task: Task }
  | { kind: 'step'; link: StepLink; of: string } // `of`: the goal or the skill
);

export interface CandidateGroup {
  name: string;
  items: Candidate[];
}

const stepsToTake = (
  planner: Planner,
  kind: StepLink['kind'],
  owners: {
    id: string;
    name: string;
    steps: { id: string; text: string; done: boolean }[];
  }[],
): Candidate[] =>
  owners.flatMap(({ id: owner, name, steps }) =>
    steps.flatMap(({ id: step, text, done }): Candidate[] => {
      const link = { kind, owner, step };
      // A step with an open task is found as that task.
      return done || taskOfStep(planner, link)
        ? []
        : [
            {
              kind: 'step',
              id: `${owner}/${step}`,
              title: text,
              link,
              of: name,
            },
          ];
    }),
  );

// What can become a result of the week. Without a query only what is close at
// hand; the rest of the open tasks and the steps of open skills are found by words.
export function priorityCandidates(
  planner: Planner,
  monday: string,
  query: string,
): CandidateGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const pinned = new Set(idsOf(planner, monday));
  const seen = new Set<string>();
  const open = (tasks: Task[]): Candidate[] =>
    tasks.flatMap((task) =>
      task.done || pinned.has(task.id) || seen.has(task.id)
        ? []
        : (seen.add(task.id),
          [{ kind: 'task' as const, id: task.id, title: task.title, task }]),
    );
  const groups: CandidateGroup[] = [
    {
      name: 'This week',
      items: open([
        ...tasksOfWeek(planner, monday),
        ...weekOf(monday).flatMap((day) => tasksOn(planner, day)),
      ]),
    },
    { name: 'Inbox', items: open(inboxTasks(planner)) },
    {
      name: 'Left from earlier',
      items: open(
        planner.tasks.filter((task) => (weekOfTask(task) ?? monday) < monday),
      ),
    },
    {
      name: 'Goal steps',
      items: stepsToTake(
        planner,
        'goal',
        planner.goals
          .filter(
            (goal) =>
              goal.year >= Number(monday.slice(0, 4)) && goalShare(goal) < 1,
          )
          .map((goal) => ({ ...goal, name: goal.title })),
      ),
    },
    ...(words.length === 0
      ? []
      : [
          {
            name: 'Roadmap steps',
            items: stepsToTake(
              planner,
              'skill',
              planner.trees.flatMap(({ skills }) =>
                skills.filter((skill) => statusOf(skill, skills) !== 'locked'),
              ),
            ),
          },
          { name: 'Later and someday', items: open(planner.tasks) },
        ]),
  ];
  return groups
    .map(({ name, items }) => ({
      name,
      items: items.filter(({ title }) => {
        const text = title.toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter(({ items }) => items.length > 0);
}
