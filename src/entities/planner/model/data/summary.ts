import type { Planner } from '../types.ts';

export interface Summary {
  counts: [name: string, count: number][];
  from: string | null; // the days of what is dated
  to: string | null;
}

// How much there is in a planner, to compare two of them
export function summaryOf(planner: Planner): Summary {
  const days = [
    ...planner.tasks.flatMap(({ date }) => date ?? []),
    ...planner.events.map(({ date }) => date),
    ...planner.workouts.map(({ date }) => date),
    ...planner.focus.map(({ date }) => date),
    ...planner.time.map(({ date }) => date),
    ...planner.invoices.map(({ date }) => date),
    ...Object.keys(planner.marks),
    ...Object.keys(planner.weights),
    ...Object.keys(planner.notes),
    ...planner.foodLogs.map(({ day }) => day),
  ].sort();
  return {
    counts: [
      ['Tasks', planner.tasks.length],
      ['Repeating tasks', planner.repeats.length],
      ['Events', planner.events.length],
      ['Goals', planner.goals.length],
      ['Roadmaps', planner.trees.length],
      ['Lessons of the course', planner.lessons.length],
      ['Interviews', planner.interviews.length],
      ['Habits', planner.habits.length],
      ['Days with habits', Object.keys(planner.marks).length],
      ['Days with planned habits', Object.keys(planner.habitDays).length],
      ['Workouts', planner.workouts.length],
      ['Workout templates', planner.workoutTemplates.length],
      ['Own and changed exercises', planner.exercises.length],
      ['Weight records', Object.keys(planner.weights).length],
      ['Gym imports', planner.imports.length],
      ['Products', planner.ingredients.length],
      ['Meals', planner.meals.length],
      ['Food entries', planner.foodLogs.length],
      ['Changes of food targets', Object.keys(planner.foodTargets).length],
      ['Focus sessions', planner.focus.length],
      ['Projects', planner.projects.length],
      ['Time entries', planner.time.length],
      ['Invoices', planner.invoices.length],
      ['Countdowns', planner.countdowns.length],
      [
        'Weeks with a top three',
        Object.values(planner.priorities).filter((ids) => ids.length > 0)
          .length,
      ],
      ['Weekly reviews', planner.reviews.length],
      ['Templates', planner.templates.length],
      ['Notes', Object.keys(planner.notes).length],
    ],
    from: days[0] ?? null,
    to: days.at(-1) ?? null,
  };
}
