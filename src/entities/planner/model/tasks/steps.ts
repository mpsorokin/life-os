// Planning of steps: a step of a goal or a skill, or getting ready for a
// milestone, has one open task at most.
import { saveTask } from '../planner.ts';
import { courseMinutes } from '../growth/course.ts';
import { placeTask, type Place } from './schedule.ts';
import type { Direction, Planner, Task } from '../types.ts';

export interface StepLink {
  kind: 'goal' | 'skill';
  owner: string;
  step: string;
}

type Links = Pick<Task, 'goal' | 'step' | 'prepares'>;

// What can be put in the plan
export interface Plannable {
  title: string;
  dir: Direction;
  links: Links;
}

export const linksTo = ({ kind, owner, step }: StepLink): Links =>
  kind === 'goal'
    ? { goal: { goal: owner, step } }
    : { step: { skill: owner, step } };

// The step as something to plan, null: it is gone or done
export function stepItem(planner: Planner, link: StepLink): Plannable | null {
  const { kind, owner, step } = link;
  const tree =
    kind === 'skill'
      ? planner.trees.find(({ skills }) => skills.some((s) => s.id === owner))
      : undefined;
  const owners = tree?.skills ?? planner.goals;
  const found = owners
    .find(({ id }) => id === owner)
    ?.steps.find(({ id }) => id === step);
  return found && !found.done
    ? { title: found.text, dir: tree?.dir ?? 'life', links: linksTo(link) }
    : null;
}

function isLinked(task: Task, { goal, step, prepares }: Links): boolean {
  if (goal)
    return task.goal?.goal === goal.goal && task.goal.step === goal.step;
  if (step)
    return task.step?.skill === step.skill && task.step.step === step.step;
  return prepares !== undefined && task.prepares === prepares;
}

// The open task that is already there
export const plannedTask = (planner: Planner, links: Links) =>
  planner.tasks.find((task) => !task.done && isLinked(task, links));

export const taskOfStep = (planner: Planner, link: StepLink) =>
  plannedTask(planner, linksTo(link));

// Puts a step in the plan. Asked for again, it moves the task it made before.
export function planItem(
  planner: Planner,
  { title, dir, links }: Plannable,
  place: Place,
  made: { id: string; created: string },
): Planner {
  const known = plannedTask(planner, links);
  const minutes = links.step && courseMinutes(links.step.step);
  return known
    ? placeTask(planner, known.id, place)
    : saveTask(planner, {
        ...made,
        title,
        dir,
        done: false,
        ...links,
        ...(minutes && { minutes }),
        ...place,
      });
}
