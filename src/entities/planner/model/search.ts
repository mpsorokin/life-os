// Search over what is stored on the device: titles of tasks, events, projects, goals,
// milestones, skills and steps, names of exercises, former ones too, and the text of
// notes.
import { exercisesOf } from './growth/catalogue.ts';
import { goalShare } from './growth/progress.ts';
import { nextOccurrences } from './tasks/repeats.ts';
import { isLearned } from './growth/skills.ts';
import { shownTrees } from './growth/course.ts';
import type {
  CalendarEvent,
  ExerciseDefinition,
  Goal,
  GoalStep,
  Milestone,
  Planner,
  Project,
  Skill,
  Step,
  Task,
  Tree,
  Workout,
} from './types.ts';

export type Found = { id: string; title: string; done: boolean } & (
  | { kind: 'task'; task: Task }
  | { kind: 'event'; event: CalendarEvent }
  | { kind: 'project'; project: Project }
  | { kind: 'goal'; goal: Goal }
  | { kind: 'goal-step'; goal: Goal; step: GoalStep }
  | { kind: 'milestone'; goal: Goal; milestone: Milestone }
  | { kind: 'skill'; tree: Tree; skill: Skill }
  | { kind: 'skill-step'; tree: Tree; skill: Skill; step: Step }
  | { kind: 'note'; day: string }
  // `workout` is the last one with it. Without one it is only in the catalogue.
  | { kind: 'exercise'; exercise: ExerciseDefinition; workout?: Workout }
);

const whenOf = (task: Task) => task.date ?? task.week ?? '9999';

// The nearest open tasks first, then the latest done ones
const byDay = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) ||
  (a.done ? -1 : 1) * whenOf(a).localeCompare(whenOf(b));

// Each exercise once: it comes back in most of the workouts. Those of the last
// workouts first.
function exercises(planner: Planner): Found[] {
  const last = new Map<string, Workout>();
  for (const workout of [...planner.workouts].sort((a, b) =>
    b.date.localeCompare(a.date),
  ))
    for (const { exerciseId } of workout.items)
      if (!last.has(exerciseId)) last.set(exerciseId, workout);
  return exercisesOf(planner)
    .map((exercise) => ({
      kind: 'exercise' as const,
      id: exercise.id,
      title: exercise.name,
      done: Boolean(exercise.archived),
      exercise,
      workout: last.get(exercise.id),
    }))
    .sort((a, b) =>
      (b.workout?.date ?? '').localeCompare(a.workout?.date ?? ''),
    );
}

const titlesOf = (found: Found) =>
  found.kind === 'exercise'
    ? [found.title, ...found.exercise.aliases]
    : [found.title];

const AROUND = 40;
const LONGEST = 120;

// The part of a note where the word is
function fragment(note: string, word: string): string {
  const text = note.replace(/\s+/g, ' ').trim();
  const at = text.toLowerCase().indexOf(word);
  const from = at > AROUND ? text.lastIndexOf(' ', at - AROUND) + 1 : 0;
  const part = text.slice(from, from + LONGEST);
  return [from > 0 && '…', part.trim(), from + LONGEST < text.length && '…']
    .filter(Boolean)
    .join('');
}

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
    ...[...planner.events]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((event) => ({
        kind: 'event' as const,
        id: event.id,
        title: event.title,
        done: false,
        event,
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
      done: Boolean(goal.completed) || goalShare(planner, goal) === 1,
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
    ...planner.goals.flatMap((goal) =>
      (goal.milestones ?? []).map((milestone) => ({
        kind: 'milestone' as const,
        id: milestone.id,
        title: milestone.title,
        done: Boolean(milestone.completed),
        goal,
        milestone,
      })),
    ),
    ...shownTrees(planner).flatMap((tree) =>
      tree.skills.map((skill) => ({
        kind: 'skill' as const,
        id: skill.id,
        title: skill.name,
        done: isLearned(skill),
        tree,
        skill,
      })),
    ),
    ...shownTrees(planner).flatMap((tree) =>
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
    ...Object.entries(planner.notes)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([day, title]) => ({
        kind: 'note' as const,
        id: day,
        title,
        done: false,
        day,
      })),
    ...exercises(planner),
  ];
}

// Every word of the query has to be in the title, in any order.
export function searchPlanner(
  planner: Planner,
  query: string,
  today: string,
): Found[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const [first] = words;
  if (first === undefined) return [];
  return everything(planner, today)
    .filter((found) =>
      titlesOf(found).some((title) => {
        const text = title.toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    )
    .map((found) =>
      found.kind === 'note'
        ? { ...found, title: fragment(found.title, first) }
        : found,
    );
}
