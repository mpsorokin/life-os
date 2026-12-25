// Goals for a year: a few steps, each may be put on a month and into the plan.
import { fromDay, upsert } from '@/shared/lib/index.ts';
import { withDone } from '../tasks/done.ts';
import type { Goal, GoalRecord, Planner } from '../types.ts';

// From November on, goals are about the next year.
export const goalYear = (today: string) => {
  const date = fromDay(today);
  return date.getFullYear() + (date.getMonth() >= 10 ? 1 : 0);
};

// Neither completed nor put off
export const isGoalActive = ({ completed, paused }: Goal) =>
  !completed && !paused;

// A task stays even if the goal step or the milestone it pointed to is gone.
function dropLostGoals(planner: Planner): Planner {
  const steps = new Set(
    planner.goals.flatMap((g) => g.steps.map((s) => `${g.id}/${s.id}`)),
  );
  const milestones = new Set(
    planner.goals.flatMap((g) => (g.milestones ?? []).map(({ id }) => id)),
  );
  return {
    ...planner,
    tasks: planner.tasks.map((task) => {
      const { goal, prepares } = task;
      const isStepLost = goal && !steps.has(`${goal.goal}/${goal.step}`);
      const isMilestoneLost = prepares && !milestones.has(prepares);
      return isStepLost || isMilestoneLost
        ? {
            ...task,
            ...(isStepLost && { goal: undefined }),
            ...(isMilestoneLost && { prepares: undefined }),
          }
        : task;
    }),
  };
}

// The steps that a goal has lost leave its milestones too.
function withOwnSteps(goal: Goal): Goal {
  if (!goal.milestones) return goal;
  const own = new Set(goal.steps.map(({ id }) => `${goal.id}/${id}`));
  return {
    ...goal,
    milestones: goal.milestones.map((milestone) => ({
      ...milestone,
      steps: milestone.steps.filter(
        (key) => !key.startsWith(`${goal.id}/`) || own.has(key),
      ),
    })),
  };
}

export const saveGoal = (planner: Planner, goal: Goal): Planner =>
  dropLostGoals({
    ...planner,
    goals: upsert(planner.goals, withOwnSteps(goal)),
  });

// Changes the saved goal: the one on the screen may be a moment old.
export function changeGoal(
  planner: Planner,
  id: string,
  change: (goal: Goal) => Goal,
): Planner {
  const saved = planner.goals.find((goal) => goal.id === id);
  return saved ? saveGoal(planner, change(saved)) : planner;
}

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
      ? withDone(task, done)
      : task,
  ),
});

// Tasks, skills and projects stay as they are.
export const completeGoal = (
  planner: Planner,
  id: string,
  completed: Goal['completed'] & {},
): Planner =>
  changeGoal(planner, id, (goal) => ({
    ...goal,
    completed,
    paused: undefined,
  }));

export const reopenGoal = (planner: Planner, id: string): Planner =>
  changeGoal(planner, id, (goal) => ({ ...goal, completed: undefined }));

export const pauseGoal = (planner: Planner, id: string, paused: boolean) =>
  changeGoal(planner, id, (goal) => ({ ...goal, paused: paused || undefined }));

export const addRecord = (planner: Planner, id: string, record: GoalRecord) =>
  changeGoal(planner, id, (goal) => ({
    ...goal,
    records: upsert(goal.records ?? [], record),
  }));

export const removeRecord = (planner: Planner, id: string, record: string) =>
  changeGoal(planner, id, (goal) => ({
    ...goal,
    records: goal.records?.filter((other) => other.id !== record),
  }));
