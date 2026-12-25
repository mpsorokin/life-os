// Search over what is stored on the device: titles of tasks, projects, goals,
// skills and steps.
import { goalShare } from './goals.ts';
import { nextOccurrences } from './repeats.ts';
import { isLearned } from './skills.ts';
import type {
  Goal,
  GoalStep,
  Planner,
  Project,
  Skill,
  Step,
  Task,
  Tree,
} from './types.ts';

export type Found = { id: string; title: string; done: boolean } & (
  | { kind: 'task'; task: Task }
  | { kind: 'project'; project: Project }
  | { kind: 'goal'; goal: Goal }
  | { kind: 'goal-step'; goal: Goal; step: GoalStep }
  | { kind: 'skill'; tree: Tree; skill: Skill }
  | { kind: 'skill-step'; tree: Tree; skill: Skill; step: Step }
);

const whenOf = (task: Task) => task.date ?? task.week ?? '9999';

// The nearest open tasks first, then the latest done ones
const byDay = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) ||
  (a.done ? -1 : 1) * whenOf(a).localeCompare(whenOf(b));

function everything(planner: Planner, today: string): Found[] {
  // Of a repeating task only the nearest occurrence is listed: they never end.
  const tasks = [...planner.tasks, ...nextOccurrences(planner, today)];
  return [
    ...tasks.sort(byDay).map((task) => ({
      kind: 'task' as const,
      id: task.id,
      title: task.title,
      done: task.done,
      task,
    })),
    ...planner.projects.map((project) => ({
      kind: 'project' as const,
      id: project.id,
      title: project.name,
      done: project.archived,
      project,
    })),
    ...planner.goals.map((goal) => ({
      kind: 'goal' as const,
      id: goal.id,
      title: goal.title,
      done: goalShare(goal) === 1,
      goal,
    })),
    ...planner.goals.flatMap((goal) =>
      goal.steps.map((step) => ({
        kind: 'goal-step' as const,
        id: `${goal.id}/${step.id}`,
        title: step.text,
        done: step.done,
        goal,
        step,
      })),
    ),
    ...planner.trees.flatMap((tree) =>
      tree.skills.map((skill) => ({
        kind: 'skill' as const,
        id: skill.id,
        title: skill.name,
        done: isLearned(skill),
        tree,
        skill,
      })),
    ),
    ...planner.trees.flatMap((tree) =>
      tree.skills.flatMap((skill) =>
        skill.steps.map((step) => ({
          kind: 'skill-step' as const,
          id: `${skill.id}/${step.id}`,
          title: step.text,
          done: step.done,
          tree,
          skill,
          step,
        })),
      ),
    ),
  ];
}

// Every word of the query has to be in the title, in any order.
export function searchPlanner(
  planner: Planner,
  query: string,
  today: string,
): Found[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return everything(planner, today).filter(({ title }) => {
    const text = title.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
