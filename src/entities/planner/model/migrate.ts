// Проверяет сохранённое и переводит прежний вид в нынешний.
import { EXAMPLE_TREES } from './exampleTrees.ts';
import type { Planner, Task } from './types.ts';

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const hasShape = (raw: unknown, lists: string[], records: string[]) =>
  isRecord(raw) &&
  lists.every((key) => Array.isArray(raw[key])) &&
  records.every((key) => isRecord(raw[key]));

// До версии 0.2 навыки были вшиты в приложение, а сохранялись только отметки шагов.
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

const LISTS = ['tasks', 'habits', 'workouts'];
const RECORDS = ['marks', 'weights'];

export function readPlanner(raw: unknown): Planner | null {
  if (hasShape(raw, [...LISTS, 'trees'], RECORDS)) return raw as Planner;
  if (hasShape(raw, LISTS, [...RECORDS, 'steps']))
    return fromV1(raw as PlannerV1);
  return null;
}
