// Validates stored data and converts older shapes to the current one.
import { EXAMPLE_TREES } from './exampleTrees.ts';
import type { Planner, Task } from './types.ts';

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const hasShape = (raw: unknown, lists: string[], records: string[]) =>
  isRecord(raw) &&
  lists.every((key) => Array.isArray(raw[key])) &&
  records.every((key) => isRecord(raw[key]));

// Before 0.2 skills were built into the app and only step marks were stored.
interface PlannerV1 extends Omit<Planner, 'trees' | 'tasks'> {
  steps: Record<string, boolean[]>;
  tasks: (Omit<Task, 'step'> & { step?: { skill: string; index: number } })[];
}

function fromV1({ steps, tasks, ...rest }: PlannerV1): Planner {
  return {
    ...rest,
    tasks: tasks.map(({ step, ...task }) =>
      step
        ? {
            ...task,
            step: { skill: step.skill, step: `${step.skill}-${step.index}` },
          }
        : task,
    ),
    trees: EXAMPLE_TREES.map((tree) => ({
      ...tree,
      skills: tree.skills.map((skill) => ({
        ...skill,
        steps: skill.steps.map((step, i) => ({
          ...step,
          done: steps[skill.id]?.[i] ?? false,
        })),
      })),
    })),
  };
}

// Goals and focus sessions appeared after 0.3: older data does not have them.
const withNewParts = (planner: Planner): Planner => ({
  ...planner,
  goals: Array.isArray(planner.goals) ? planner.goals : [],
  focus: Array.isArray(planner.focus) ? planner.focus : [],
});

const LISTS = ['tasks', 'habits', 'workouts'];
const RECORDS = ['marks', 'weights'];

export function readPlanner(raw: unknown): Planner | null {
  if (hasShape(raw, [...LISTS, 'trees'], RECORDS))
    return withNewParts(raw as Planner);
  if (hasShape(raw, LISTS, [...RECORDS, 'steps']))
    return withNewParts(fromV1(raw as PlannerV1));
  return null;
}
