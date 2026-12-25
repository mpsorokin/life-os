// Every entry of a report belongs to exactly one area: its project or, without one,
// the direction of its task. Tracked time with neither is unassigned.
import {
  DIRECTIONS,
  findProject,
  findTask,
  type Direction,
  type Planner,
  type Task,
  type TimeEntry,
} from '@/entities/planner/index.ts';

export type Area = `project:${string}` | `dir:${Direction}` | 'unassigned';

export const UNASSIGNED: Area = 'unassigned';

export interface Belongs {
  project?: string | null;
  dir?: Direction;
}

export interface Filter {
  project: string | null;
  dir: Direction | null;
}

export const fits = (filter: Filter, { project, dir }: Belongs) =>
  (!filter.project || filter.project === project) &&
  (!filter.dir || filter.dir === dir);

export function areaOf(planner: Planner, { project, dir }: Belongs): Area {
  const found = findProject(planner, project);
  if (found) return `project:${found.id}`;
  return dir ? `dir:${dir}` : UNASSIGNED;
}

export const ofTask = ({ project, dir }: Task): Belongs => ({ project, dir });

// The project of the entry itself wins: an invoice is made by it.
export function ofEntry(
  planner: Planner,
  entry: Pick<TimeEntry, 'project' | 'task'>,
): Belongs {
  const task = entry.task ? findTask(planner, entry.task) : undefined;
  return { project: entry.project ?? task?.project, dir: task?.dir };
}

export function areaLook(planner: Planner, area: Area) {
  if (area === 'unassigned')
    return { name: 'Unassigned', color: 'var(--ring)' };
  const id = area.slice(area.indexOf(':') + 1);
  if (area.startsWith('dir:')) return DIRECTIONS[id as Direction];
  const project = findProject(planner, id);
  return {
    name: project?.name ?? 'Unassigned',
    color: project?.color ?? 'var(--ring)',
  };
}
