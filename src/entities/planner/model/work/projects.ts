// Projects. A project may have a client, an hourly rate and its own columns.
import type { Currency, Planner } from '../types.ts';

export const CURRENCIES: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
};
export const CURRENCY_IDS = Object.keys(CURRENCIES) as Currency[];
export const DEFAULT_CURRENCY: Currency = 'USD';

export const findProject = (planner: Planner, id: string | null | undefined) =>
  id ? planner.projects.find((project) => project.id === id) : undefined;

export const activeProjects = (planner: Planner) =>
  planner.projects.filter((project) => !project.archived);

// What can be chosen for something: the active ones and the one it has already
export const projectChoices = (planner: Planner, id: string | undefined) =>
  planner.projects.filter((project) => !project.archived || project.id === id);

// Tasks and tracked time outlive the project.
export const removeProject = (planner: Planner, id: string): Planner => ({
  ...planner,
  projects: planner.projects.filter((project) => project.id !== id),
  tasks: planner.tasks.map((task) =>
    task.project === id ? { ...task, project: undefined } : task,
  ),
  repeats: planner.repeats.map((repeat) =>
    repeat.task.project === id
      ? { ...repeat, task: { ...repeat.task, project: undefined } }
      : repeat,
  ),
  templates: planner.templates.map((template) =>
    template.kind === 'day' &&
    template.items.some(({ project }) => project === id)
      ? {
          ...template,
          items: template.items.map((item) =>
            item.project === id ? { ...item, project: undefined } : item,
          ),
        }
      : template,
  ),
  time: planner.time.map((entry) =>
    entry.project === id ? { ...entry, project: null } : entry,
  ),
});
