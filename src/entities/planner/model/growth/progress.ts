// How far a goal is. Each goal is counted in one way, see GoalProgress.
import { weekOf } from '@/shared/lib/index.ts';
import { sumMinutes } from '../work/time.ts';
import { lastWeighing } from './bodyWeight.ts';
import { ownParts, skillParts } from './goalParts.ts';
import { isGoalActive } from './goals.ts';
import { habitAmount, habitDates, isHabitDone } from './habits.ts';
import type { Goal, GoalProgress, Planner, Task, TimeEntry } from '../types.ts';

export const progressOf = (goal: Goal): GoalProgress =>
  goal.progress ?? { kind: 'checklist' };

export interface Progress {
  done: number;
  total: number;
  share: number; // 0…1, whatever the numbers are
  // Nothing to divide by: 'empty' has nothing to count yet, a value that is at its
  // target from the start ('reached') waits for a confirmation.
  problem: 'empty' | 'reached' | null;
}

const clamp = (share: number) => Math.min(Math.max(share, 0), 1);

const ratio = (done: number, total: number): Progress => ({
  done,
  total,
  share: total > 0 ? clamp(done / total) : 0,
  problem: total > 0 ? null : 'empty',
});

const steps = (parts: { done: boolean }[]) =>
  ratio(parts.filter(({ done }) => done).length, parts.length);

const within =
  ({ from, to }: { from: string; to: string | null }) =>
  (day: string) =>
    day >= from && (to === null || day <= to);

// The tasks that move the goal: those of its steps, skills, milestones and projects
export function goalTasks(planner: Planner, goal: Goal): Task[] {
  const milestones = new Set(goal.milestones?.map(({ id }) => id));
  return planner.tasks.filter(
    (task) =>
      task.goal?.goal === goal.id ||
      (task.step && goal.skills?.includes(task.step.skill)) ||
      (task.prepares && milestones.has(task.prepares)) ||
      (task.project && goal.projects?.includes(task.project)),
  );
}

// Planned for a day of the week or for the whole of it
export function goalTasksInWeek(planner: Planner, goal: Goal, day: string) {
  const days = weekOf(day);
  return goalTasks(planner, goal).filter((task) =>
    days.includes(task.date ?? task.week ?? ''),
  );
}

// Finished time of its tasks and projects. An entry that belongs to both is one
// entry of the list, so it counts once.
export function goalEntries(planner: Planner, goal: Goal): TimeEntry[] {
  const tasks = new Set(goalTasks(planner, goal).map(({ id }) => id));
  return planner.time.filter(
    ({ end, task, project }) =>
      end !== null &&
      ((task && tasks.has(task)) ||
        (project && goal.projects?.includes(project))),
  );
}

// How many times something happened, by days
export function eventsOf(
  planner: Planner,
  progress: GoalProgress & { kind: 'frequency' },
): [day: string, times: number][] {
  const isIn = within(progress);
  if (progress.source === 'workouts')
    return planner.workouts
      .filter(({ done, date }) => done && isIn(date))
      .map(({ date }) => [date, 1]);
  if (progress.source === 'focus')
    return planner.focus
      .filter(({ date }) => isIn(date))
      .map(({ date }) => [date, 1]);
  const habit = planner.habits.find(({ id }) => id === progress.habit);
  if (!habit) return [];
  // A day of a habit counts once it is done, its marks count one by one. What a journal
  // says counts as one for a day.
  return habitDates(planner, habit)
    .filter(isIn)
    .filter(
      (day) => progress.count === 'events' || isHabitDone(planner, habit, day),
    )
    .map((day) => [day, habitAmount(planner, habit, day)]);
}

// The last value by date, null: nothing is measured yet
export function currentValue(
  planner: Planner,
  goal: Goal,
  source: 'records' | 'weight',
): number | null {
  if (source === 'weight') return lastWeighing(planner)?.kg ?? null;
  return (
    (goal.records ?? []).reduce<{ date: string; value: number } | null>(
      (last, record) => (last && last.date > record.date ? last : record),
      null,
    )?.value ?? null
  );
}

// What it comes to now, even if the goal is completed
export function countGoal(planner: Planner, goal: Goal): Progress {
  const progress = progressOf(goal);
  switch (progress.kind) {
    case 'checklist':
      return steps(ownParts(goal).filter(({ optional }) => !optional));
    case 'roadmap':
      return steps(skillParts(planner, goal));
    case 'numeric':
      return ratio(
        // Sums such as 0.1 + 0.2 without their tail
        Number(
          (goal.records ?? [])
            .reduce((sum, { value }) => sum + value, 0)
            .toFixed(2),
        ),
        progress.target,
      );
    case 'frequency': {
      const events = eventsOf(planner, progress);
      return ratio(
        progress.count === 'days'
          ? new Set(events.map(([day]) => day)).size
          : events.reduce((sum, [, times]) => sum + times, 0),
        progress.target,
      );
    }
    case 'duration': {
      const isIn = within(progress);
      return ratio(
        progress.source === 'focus'
          ? planner.focus
              .filter(({ date }) => isIn(date))
              .reduce((sum, { minutes }) => sum + minutes, 0)
          : sumMinutes(
              goalEntries(planner, goal).filter(({ date }) => isIn(date)),
            ),
        progress.minutes,
      );
    }
    case 'value': {
      const { start, target, source } = progress;
      const current = currentValue(planner, goal, source) ?? start;
      return start === target
        ? { done: current, total: target, share: 0, problem: 'reached' }
        : {
            done: current,
            total: target,
            share: clamp((current - start) / (target - start)),
            problem: null,
          };
    }
    case 'milestone':
      return ratio(goal.completed ? 1 : 0, 1);
  }
}

// A completed goal stays as far as it was on that day.
export const goalShare = (planner: Planner, goal: Goal) =>
  goal.completed?.share ?? countGoal(planner, goal).share;

// Active goals of this year or later that are not reached yet
export const openGoals = (planner: Planner, today: string) =>
  planner.goals.filter(
    (goal) =>
      Math.max(goal.year, Number(goal.due?.slice(0, 4) ?? 0)) >=
        Number(today.slice(0, 4)) &&
      isGoalActive(goal) &&
      goalShare(planner, goal) < 1,
  );

// 100 only when nothing is left: 199 of 200 is still 99%.
export const percentOf = (share: number) =>
  share < 1 ? Math.min(99, Math.round(share * 100)) : 100;
