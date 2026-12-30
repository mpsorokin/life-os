// Addresses of the pages. The routes themselves are in src/app/router.tsx.
export const PATHS = {
  today: '/',
  customize: '/?customize',
  planner: '/planner',
  hours: '/planner/hours',
  month: '/planner/month',
  year: '/planner/year',
  inbox: '/planner/inbox',
  review: '/planner/review',
  templates: '/planner/templates',
  work: '/work',
  projects: '/work/projects',
  time: '/work/time',
  invoices: '/work/invoices',
  goals: '/goals',
  newWeightGoal: '/goals?new=weight',
  roadmaps: '/goals/roadmaps',
  course: '/goals/course',
  courseInterview: '/goals/course/interview',
  milestones: '/goals/milestones',
  completedGoals: '/goals/completed',
  habits: '/lifestyle/habits',
  gym: '/gym',
  exercises: '/gym/exercises',
  workoutTemplates: '/gym/templates',
  weight: '/lifestyle/weight',
  nutrition: '/lifestyle/nutrition',
  reading: '/reading',
  goalReading: '/reading?tab=goals',
  insights: '/insights',
} as const;

// Addresses of one thing. A day that is today has no parameter, so the page moves
// to the new day by itself.
export const pathTo = {
  document: (id: string) => `${PATHS.reading}/${id}`,
  day: (day: string, today: string) =>
    day === today ? PATHS.today : `${PATHS.today}?day=${day}`,
  note: (day: string, today: string) =>
    day === today ? `${PATHS.today}?note` : `${PATHS.today}?day=${day}&note`,
  week: (day: string, today: string) =>
    day === today ? PATHS.planner : `${PATHS.planner}?day=${day}`,
  // Always with a day: without one the page opens the last week that is over.
  review: (day: string) => `${PATHS.review}?day=${day}`,
  // The report for a day, for its week or for the last days up to it
  insights: (period: 'day' | 'week' | '7', day: string) =>
    `${PATHS.insights}?period=${period}&day=${day}`,
  // Opens the entry among the others of its week
  entry: (id: string, day: string) => `${PATHS.time}?day=${day}&entry=${id}`,
  project: (id: string) => `${PATHS.work}?project=${id}`,
  invoice: (id: string) => `${PATHS.invoices}/${id}`,
  // With a step or a milestone, the page shows it and moves the focus there.
  goal: (id: string, show?: string) =>
    `${PATHS.goals}/${id}${show === undefined ? '' : `?show=${show}`}`,
  tree: (id: string) => `${PATHS.roadmaps}?tree=${id}`,
  skill: (id: string) => `${PATHS.roadmaps}?skill=${id}`,
  // The card of a habit, an archived one too, with the week of the day
  habit: (id: string, day: string) =>
    `${PATHS.habits}?day=${day}&habit=${encodeURIComponent(id)}`,
  // The year with the days of one habit
  habitYear: (id: string, day: string) =>
    `${PATHS.year}?day=${day}&habit=${encodeURIComponent(id)}`,
  // Opens the weight of that day to write down or correct
  weight: (day: string) => `${PATHS.weight}?day=${day}`,
  // The journal of food of that day
  food: (day: string, today: string) =>
    day === today ? PATHS.nutrition : `${PATHS.nutrition}?day=${day}`,
  workout: (id: string) => `${PATHS.gym}?workout=${id}`,
  // The id may be made of a name in any language.
  exercise: (id: string) =>
    `${PATHS.exercises}?exercise=${encodeURIComponent(id)}`,
  // The journal with only the workouts that have it
  workoutsWith: (id: string) =>
    `${PATHS.gym}?exercise=${encodeURIComponent(id)}#journal`,
};
