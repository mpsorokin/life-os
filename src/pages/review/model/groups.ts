import {
  findProject,
  isOverdueTask,
  type Planner,
  type ReviewRow,
} from '@/entities/planner/index.ts';
import { groupBy, longDate } from '@/shared/lib/index.ts';

export type GroupOrder = 'day' | 'project';

const LAST = '\uffff';

// Rows with a missed deadline come first, then by days or by projects.
export function groupRows(
  planner: Planner,
  rows: ReviewRow[],
  order: GroupOrder,
  now: Date,
): { name: string; rows: ReviewRow[] }[] {
  const isLate = ({ task }: ReviewRow) => task && isOverdueTask(task, now);
  const projectOf = ({ task }: ReviewRow) =>
    findProject(planner, task?.project)?.name;
  const keyOf = (row: ReviewRow) =>
    order === 'day' ? (row.was.date ?? '') : (projectOf(row) ?? LAST);
  const nameOf = (key: string) =>
    order === 'project'
      ? key === LAST
        ? 'No project'
        : key
      : key
        ? longDate(key)
        : 'For the week';
  const late = rows.filter(isLate);
  const groups = [
    ...groupBy(
      rows.filter((row) => !isLate(row)),
      keyOf,
    ),
  ].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return [
    ...(late.length > 0 ? [{ name: 'Overdue', rows: late }] : []),
    ...groups.map(([key, list]) => ({ name: nameOf(key), rows: list })),
  ];
}
