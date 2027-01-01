// What the cards of Today show, worked out from the plan
import { MAX_GOALS } from '@/entities/account/index.ts';
import {
  besideTasks,
  deadlinesOn,
  dayTotal,
  eventsOn,
  findSkill,
  findTask,
  fixedTotal,
  habitShare,
  habitsOfWeek,
  habitsOn,
  importLabel,
  lastingChanges,
  lateWeekTasks,
  missedDeadlines,
  nextPart,
  openGoals,
  taskEntries,
  taskOfStep,
  tasksOfWeek,
  tasksOn,
  weeklyTotal,
  type Goal,
  type GoalPart,
  type PlanChange,
  type PlanEvent,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  addDays,
  dayAndMonth,
  daysBetween,
  mondayOf,
  weekOf,
} from '@/shared/lib/index.ts';

const AHEAD = 14;

const daysAfter = (day: string, count: number) =>
  Array.from({ length: count }, (_, i) => addDays(day, i + 1));

// The lists of one day. A task has several reasons to be here (planned for the
// day, due today, left from the week), but it gets one row.
export function dayLists(planner: Planner, day: string, today: string) {
  const isToday = day === today;
  const seen = new Set<string>();
  const fresh = (tasks: Task[]) =>
    tasks.filter(({ id }) => !seen.has(id) && seen.add(id));
  return {
    tasks: fresh(tasksOn(planner, day)),
    deadlines: fresh([
      ...(isToday ? missedDeadlines(planner, day) : []),
      ...deadlinesOn(planner, day),
    ]),
    ofWeek: fresh([
      ...(isToday ? lateWeekTasks(planner, today) : []),
      ...tasksOfWeek(planner, day),
    ]),
  };
}

// The nearest event or open task with a time: later today or in the next two weeks.
// `minute` and `start` count from the midnight of the day and may go past the next.
export function nextTimed(planner: Planner, today: string, minute: number) {
  for (const day of [today, ...daysAfter(today, AHEAD)]) {
    const [entry] = [
      ...taskEntries(tasksOn(planner, day)),
      ...besideTasks(planner, day),
    ]
      .filter(
        ({ task, start }) => !task?.done && (day > today || start >= minute),
      )
      .sort((a, b) => a.start - b.start);
    if (entry) return { ...entry, day };
  }
  return null;
}

// Only promote a task from the selected day. A meeting earlier than the main
// task still gets its own reminder, never the main task's completion button.
export function featuredTask(
  planner: Planner,
  day: string,
  today: string,
  minute: number,
) {
  const tasks = tasksOn(planner, day);
  const main = tasks.find((task) => task.main);
  if (main || day < today) return main;
  const next = nextTimed(planner, day, day === today ? minute : 0);
  if (next?.day === day && next.event) return undefined;
  return (
    tasks.find((task) => task.id === next?.task?.id) ??
    tasks.find((task) => !task.done)
  );
}

// Days after today that have events or open tasks, those without a time at the end
export const comingDays = (planner: Planner, today: string, count: number) =>
  daysAfter(today, count)
    .map((day) => ({
      day,
      tasks: tasksOn(planner, day).filter((task) => !task.done),
      events: eventsOn(planner, day),
    }))
    .filter(({ tasks, events }) => tasks.length + events.length > 0);

// The whole plan of the week, not only the days that have passed
export function weekProgress(planner: Planner, day: string, today: string) {
  const days = weekOf(day);
  const tasks = [
    ...days.flatMap((d) => tasksOn(planner, d)),
    ...tasksOfWeek(planner, day),
  ];
  return {
    tasks: { done: tasks.filter((t) => t.done).length, total: tasks.length },
    habits: fixedTotal(planner, days),
    weekly: weeklyTotal(habitsOfWeek(planner, mondayOf(day), today)),
  };
}

export interface ActiveGoal {
  goal: Goal;
  step: GoalPart | null; // the next one, null: there are no open steps
  planned: Task | null; // the open task that closes it
}

// The pinned goals in their order, or the first ones that are not finished
export function activeGoals(
  planner: Planner,
  today: string,
  pinned: string[] = [],
): ActiveGoal[] {
  const open = openGoals(planner, today);
  const chosen = pinned.flatMap(
    (id) => open.find((goal) => goal.id === id) ?? [],
  );
  return (chosen.length > 0 ? chosen : open).slice(0, MAX_GOALS).map((goal) => {
    const step = nextPart(planner, goal);
    const planned = step && taskOfStep(planner, step.link);
    return { goal, step, planned: planned ?? null };
  });
}

// Full days that have passed. Today is still among those left.
export function yearProgress(today: string) {
  const year = Number(today.slice(0, 4));
  const passed = daysBetween(`${year}-01-01`, today);
  const total = daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
  return { year, passed, total, left: total - passed };
}

// “2.4”, “3”
export const shortNumber = (value: number) => String(Number(value.toFixed(1)));

// Why the ring shows this percentage
export function totalLabel(planner: Planner, day: string): string {
  const { done, total } = dayTotal(planner, day);
  if (total === 0) return 'Nothing is planned for this day.';
  const parts = habitsOn(planner, day).some(
    (habit) => habitShare(planner, habit, day) % 1 > 0,
  );
  return [
    `${shortNumber(done)} of ${total} done.`,
    parts && 'A habit done in part counts by its share.',
  ]
    .filter(Boolean)
    .join(' ');
}

/* Recent activity */

export interface Activity {
  id: string;
  at: number;
  what: string;
  title: string;
  task: string | null; // null: there is nothing to open any more
}

const STAGES = { todo: 'Put back', doing: 'Started', done: 'Done' };

function describe(
  planner: Planner,
  event: PlanEvent,
): Pick<Activity, 'what' | 'title' | 'task'> | null {
  if (event.kind === 'removed')
    return { what: 'Removed', title: event.title, task: null };
  if (event.kind === 'workout')
    return {
      what: event.done ? 'Workout finished' : 'Workout removed',
      title: dayAndMonth(event.date),
      task: null,
    };
  if (event.kind === 'import')
    return {
      what: event.done ? 'Gym history imported' : 'Import taken back',
      title: importLabel(event.workouts, event.weights),
      task: null,
    };
  if (event.kind === 'moved' || event.kind === 'reached') {
    const goal = planner.goals.find(({ id }) => id === event.goal);
    const about = event.milestone
      ? goal?.milestones?.find(({ id }) => id === event.milestone)
      : goal;
    const name = event.milestone ? 'Milestone' : 'Goal';
    if (!about) return null;
    return {
      what:
        event.kind === 'moved'
          ? `Milestone moved to ${dayAndMonth(event.to)}`
          : `${name} ${event.done ? 'completed' : 'reopened'}`,
      title: about.title,
      task: null,
    };
  }
  if (event.kind === 'step') {
    const owner =
      event.of === 'goal'
        ? planner.goals.find(({ id }) => id === event.owner)
        : findSkill(planner, event.owner);
    const step = owner?.steps.find(({ id }) => id === event.step);
    return step
      ? {
          what: event.done ? 'Step done' : 'Step reopened',
          title: step.text,
          task: null,
        }
      : null;
  }
  const repeat = planner.repeats.find(({ id }) => id === event.task);
  const task = findTask(planner, event.task);
  const title = task?.title ?? repeat?.task.title;
  if (title === undefined) return null; // removed later, that has its own row
  const what =
    event.kind === 'added'
      ? 'Added'
      : event.kind === 'planned'
        ? 'Replanned'
        : event.from === 'done'
          ? 'Reopened'
          : STAGES[event.to];
  return { what, title, task: task?.id ?? null };
}

// Newest first, without what was undone
export const recentActivity = (
  planner: Planner,
  changes: PlanChange[],
  count: number,
): Activity[] =>
  lastingChanges(changes)
    .reverse()
    .flatMap(({ id, at, events }) =>
      events.flatMap((event, i) => {
        const row = describe(planner, event);
        return row ? [{ id: `${id}-${i}`, at, ...row }] : [];
      }),
    )
    .slice(0, count);
