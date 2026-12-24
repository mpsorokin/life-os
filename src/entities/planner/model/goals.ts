// Goals for a year: a few steps, each may be put on a month and into the plan.
import { fromDay } from '@/shared/lib/index.ts';
import type { Goal, Planner } from './types.ts';

// From November on, goals are about the next year.
export const goalYear = (today: string) => {
  const date = fromDay(today);
  return date.getFullYear() + (date.getMonth() >= 10 ? 1 : 0);
};

export const goalShare = (goal: Goal) =>
  goal.steps.length === 0
    ? 0
    : goal.steps.filter((step) => step.done).length / goal.steps.length;

// A task stays even if the goal step it pointed to is gone.
function dropLostGoals(planner: Planner): Planner {
  const known = new Set(
    planner.goals.flatMap((g) => g.steps.map((s) => `${g.id}/${s.id}`)),
  );
  return {
    ...planner,
    tasks: planner.tasks.map((task) =>
      !task.goal || known.has(`${task.goal.goal}/${task.goal.step}`)
        ? task
        : { ...task, goal: undefined },
    ),
  };
}

export const saveGoal = (planner: Planner, goal: Goal): Planner =>
  dropLostGoals({
    ...planner,
    goals: planner.goals.some((g) => g.id === goal.id)
      ? planner.goals.map((g) => (g.id === goal.id ? goal : g))
      : [...planner.goals, goal],
  });

export const removeGoal = (planner: Planner, id: string): Planner =>
  dropLostGoals({
    ...planner,
    goals: planner.goals.filter((goal) => goal.id !== id),
  });

// A step and the tasks that point to it are closed together.
export const setGoalStep = (
  planner: Planner,
  goalId: string,
  stepId: string,
  done: boolean,
): Planner => ({
  ...planner,
  goals: planner.goals.map((goal) =>
    goal.id === goalId
      ? {
          ...goal,
          steps: goal.steps.map((s) => (s.id === stepId ? { ...s, done } : s)),
        }
      : goal,
  ),
  tasks: planner.tasks.map((task) =>
    task.goal?.goal === goalId && task.goal.step === stepId
      ? { ...task, done }
      : task,
  ),
});
