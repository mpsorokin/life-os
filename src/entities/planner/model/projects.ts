// Projects and the board. A project may have a client and an hourly rate.
import { saveTask, toggleTask, upsert } from './planner.ts';
import type { Currency, Planner, Project, Task } from './types.ts';

export const CURRENCIES: Record<Currency, string> = {
  RUB: '₽',
  EUR: '€',
  USD: '$',
};
export const CURRENCY_IDS = Object.keys(CURRENCIES) as Currency[];

export const findProject = (planner: Planner, id: string | null | undefined) =>
  id ? planner.projects.find((project) => project.id === id) : undefined;

export const activeProjects = (planner: Planner) =>
  planner.projects.filter((project) => !project.archived);

export const saveProject = (planner: Planner, project: Project): Planner => ({
  ...planner,
  projects: upsert(planner.projects, project),
});

// Tasks and tracked time outlive the project.
export const removeProject = (planner: Planner, id: string): Planner => ({
  ...planner,
  projects: planner.projects.filter((project) => project.id !== id),
  tasks: planner.tasks.map((task) =>
    task.project === id ? { ...task, project: undefined } : task,
  ),
  time: planner.time.map((entry) =>
    entry.project === id ? { ...entry, project: null } : entry,
  ),
});

/* Board */

export const STAGES = ['todo', 'doing', 'done'] as const;
export type Stage = (typeof STAGES)[number];

export const stageOf = (task: Task): Stage =>
  task.done ? 'done' : task.doing ? 'doing' : 'todo';

// Open cards keep the order of the task list, done ones go newest first.
export function cardsOf(planner: Planner, stage: Stage, project?: string) {
  const cards = planner.tasks.filter(
    (task) => stageOf(task) === stage && (!project || task.project === project),
  );
  return stage === 'done'
    ? cards.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    : cards;
}

// Puts a card into a column, before another card or at the end.
export function moveCard(
  planner: Planner,
  id: string,
  stage: Stage,
  before: string | null,
): Planner {
  const task = planner.tasks.find((t) => t.id === id);
  if (!task) return planner;
  let next = planner;
  // Closing goes through toggleTask: it also closes the skill or goal step.
  if (task.done !== (stage === 'done')) next = toggleTask(next, id);
  const moved = next.tasks.find((t) => t.id === id) ?? task;
  if (stage !== 'done')
    next = saveTask(next, { ...moved, doing: stage === 'doing' });
  if (before === id || stage === 'done') return next;
  const card = next.tasks.find((t) => t.id === id) ?? moved;
  const rest = next.tasks.filter((t) => t.id !== id);
  const at = rest.findIndex((t) => t.id === before);
  rest.splice(at < 0 ? rest.length : at, 0, card);
  return { ...next, tasks: rest };
}
