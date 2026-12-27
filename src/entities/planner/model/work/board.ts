// The board. It shows the tasks of the plan, a project may have its own columns.
import { upsert } from '@/shared/lib/index.ts';
import { findProject } from './projects.ts';
import { saveTask, toggleTask } from '../planner.ts';
import { nextOccurrences } from '../tasks/repeats.ts';
import type { BoardColumn, Planner, Project, Stage, Task } from '../types.ts';

export const DEFAULT_COLUMNS: BoardColumn[] = [
  { id: 'todo', name: 'To do', stage: 'todo' },
  { id: 'doing', name: 'In progress', stage: 'doing' },
  { id: 'done', name: 'Done', stage: 'done' },
];

// What a board shows: a project, tasks without one (null) or everything.
export type Lane = string | null | undefined;

export const columnsOf = (planner: Planner, lane: Lane) =>
  findProject(planner, lane)?.columns ?? DEFAULT_COLUMNS;

export const stageOf = (task: Pick<Task, 'done' | 'doing'>): Stage =>
  task.done ? 'done' : task.doing ? 'doing' : 'todo';

// The column a task remembers counts only while it agrees with the stage:
// the task may have been moved on the board of all projects.
function columnFor(
  columns: BoardColumn[],
  task: Pick<Task, 'done' | 'doing' | 'column'>,
) {
  const stage = stageOf(task);
  const fitting = columns.filter((column) => column.stage === stage);
  return (
    fitting.find((column) => column.id === task.column) ??
    fitting[0] ??
    columns[0]
  );
}

// Where a task stands on the board of its project
export const columnOf = (
  planner: Planner,
  task: Pick<Task, 'done' | 'doing' | 'column' | 'project'>,
) => columnFor(columnsOf(planner, task.project), task);

const isIn = (planner: Planner, lane: Lane, task: Task) =>
  lane === undefined ||
  (findProject(planner, task.project)?.id ?? null) === lane;

export interface FilledColumn extends BoardColumn {
  cards: Task[];
}

// Open cards keep the order of the task list, done ones go newest first.
// Of a repeating task only the nearest occurrence is shown.
export function boardOf(
  planner: Planner,
  today: string,
  lane: Lane,
): FilledColumn[] {
  const columns = columnsOf(planner, lane);
  const tasks = [...planner.tasks, ...nextOccurrences(planner, today)].filter(
    (task) => isIn(planner, lane, task),
  );
  return columns.map((column) => {
    const cards = tasks.filter(
      (task) => columnFor(columns, task)?.id === column.id,
    );
    return {
      ...column,
      cards:
        column.stage === 'done'
          ? cards.sort((a, b) =>
              (b.date ?? b.week ?? '').localeCompare(a.date ?? a.week ?? ''),
            )
          : cards,
    };
  });
}

export interface Spot {
  lane: Lane; // undefined: the project of the card does not change
  column: string;
  before: string | null; // the card it lands above, null: at the end
}

// Puts a card into a column, before another card or at the end.
export function moveCard(
  planner: Planner,
  id: string,
  { lane, column, before }: Spot,
  today: string,
): Planner {
  const board = boardOf(planner, today, lane);
  const target = board.find((c) => c.id === column);
  const all = [...planner.tasks, ...nextOccurrences(planner, today)];
  const task = all.find((t) => t.id === id);
  if (!task || !target) return planner;
  const closed = target.stage === 'done';

  // Occurrences above the card get stored: only stored tasks have an order.
  const above = target.cards.findIndex((card) => card.id === before);
  let next = closed
    ? planner
    : target.cards
        .slice(0, above < 0 ? undefined : above + 1)
        .filter((card) => !planner.tasks.some((t) => t.id === card.id))
        .reduce(saveTask, planner);

  // Closing goes through toggleTask: it also closes the skill or goal step.
  if (task.done !== closed) next = toggleTask(next, id);
  const moved = {
    ...(next.tasks.find((t) => t.id === id) ?? task),
    ...(lane === undefined ? {} : { project: lane ?? undefined }),
    ...(closed ? {} : { doing: target.stage === 'doing' }),
    // The board of everything knows nothing about own columns.
    ...(closed || lane === undefined ? {} : { column }),
  };
  next = saveTask(next, moved);
  if (before === id || closed) return next;
  const rest = next.tasks.filter((t) => t.id !== id);
  const at = rest.findIndex((t) => t.id === before);
  rest.splice(at < 0 ? rest.length : at, 0, moved);
  return { ...next, tasks: rest };
}

// Cards of a removed column go to another one of the same stage. If a column
// has changed its stage, its cards change with it.
export function saveProject(planner: Planner, project: Project): Planner {
  const before = columnsOf(planner, project.id);
  const after = project.columns ?? DEFAULT_COLUMNS;
  const saved = { ...planner, projects: upsert(planner.projects, project) };
  if (before === after) return saved;
  return {
    ...saved,
    tasks: planner.tasks.map((task) => {
      if (task.project !== project.id || task.done) return task;
      const was = columnFor(before, task)?.id;
      const stage = after.find((c) => c.id === was)?.stage ?? stageOf(task);
      const now = columnFor(after, {
        ...task,
        column: was,
        doing: stage === 'doing',
      });
      return { ...task, column: now?.id, doing: now?.stage === 'doing' };
    }),
  };
}
