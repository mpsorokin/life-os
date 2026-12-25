// Results to check on a day. A milestone lives in its goal.
import { daysBetween, upsert } from '@/shared/lib/index.ts';
import { goalParts, type GoalPart } from './goalParts.ts';
import { changeGoal, isGoalActive } from './goals.ts';
import { linksTo, type Plannable } from '../tasks/steps.ts';
import type { Goal, Milestone, Planner } from '../types.ts';

export const SOON = 7; // days

export type MilestoneStatus = 'overdue' | 'soon' | 'upcoming' | 'completed';

export function milestoneStatus(
  { date, completed }: Milestone,
  today: string,
): MilestoneStatus {
  if (completed) return 'completed';
  if (date < today) return 'overdue';
  return daysBetween(today, date) <= SOON ? 'soon' : 'upcoming';
}

export interface GoalMilestone {
  goal: Goal;
  milestone: Milestone;
}

// The nearest first
export const allMilestones = (planner: Planner): GoalMilestone[] =>
  planner.goals
    .flatMap((goal) =>
      (goal.milestones ?? []).map((milestone) => ({ goal, milestone })),
    )
    .sort((a, b) => a.milestone.date.localeCompare(b.milestone.date));

// Those still ahead, of goals that are not completed or paused
export const openMilestones = (planner: Planner) =>
  allMilestones(planner).filter(
    ({ goal, milestone }) => isGoalActive(goal) && !milestone.completed,
  );

export const milestonesOn = (planner: Planner, day: string) =>
  allMilestones(planner).filter(
    ({ goal, milestone }) => milestone.date === day && !goal.paused,
  );

// A new date keeps the old ones. The steps stay as they are.
export const saveMilestone = (
  planner: Planner,
  goalId: string,
  milestone: Milestone,
): Planner =>
  changeGoal(planner, goalId, (goal) => {
    const old = goal.milestones?.find(({ id }) => id === milestone.id);
    return {
      ...goal,
      milestones: upsert(
        goal.milestones ?? [],
        old && old.date !== milestone.date
          ? { ...milestone, moved: [...(old.moved ?? []), old.date] }
          : milestone,
      ),
    };
  });

export const removeMilestone = (planner: Planner, goalId: string, id: string) =>
  changeGoal(planner, goalId, (goal) => ({
    ...goal,
    milestones: goal.milestones?.filter((other) => other.id !== id),
  }));

// `day` is when it was reached, undefined opens it again.
export const reachMilestone = (
  planner: Planner,
  goalId: string,
  id: string,
  day: string | undefined,
) =>
  changeGoal(planner, goalId, (goal) => ({
    ...goal,
    milestones: goal.milestones?.map((other) =>
      other.id === id ? { ...other, completed: day } : other,
    ),
  }));

export function milestoneParts(
  planner: Planner,
  goal: Goal,
  { steps }: Milestone,
): GoalPart[] {
  const keys = new Set(steps);
  return goalParts(planner, goal).filter(({ key }) => keys.has(key));
}

export const planOfPart = ({ text, dir, link }: GoalPart): Plannable => ({
  title: text,
  dir,
  links: linksTo(link),
});

// What to plan to be ready: its next step that can be started, or without one a
// task of its own
export function preparationOf(
  planner: Planner,
  goal: Goal,
  milestone: Milestone,
): Plannable {
  const step = milestoneParts(planner, goal, milestone).find(
    ({ done, waits }) => !done && waits.length === 0,
  );
  return step
    ? planOfPart(step)
    : {
        title: `Prepare: ${milestone.title}`,
        dir: 'life',
        links: { prepares: milestone.id },
      };
}
