// Addresses of the pages. The routes themselves are in src/app/router.tsx.
export const PATHS = {
  today: '/',
  customize: '/?customize',
  planner: '/planner',
  hours: '/planner/hours',
  month: '/planner/month',
  year: '/planner/year',
  inbox: '/planner/inbox',
  work: '/work',
  projects: '/work/projects',
  time: '/work/time',
  invoices: '/work/invoices',
  goals: '/goals',
  roadmaps: '/goals/roadmaps',
  habits: '/lifestyle/habits',
  gym: '/lifestyle/gym',
  weight: '/lifestyle/weight',
  reading: '/reading',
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
  project: (id: string) => `${PATHS.work}?project=${id}`,
  invoice: (id: string) => `${PATHS.invoices}/${id}`,
  goal: (id: string) => `${PATHS.goals}?goal=${id}`,
  tree: (id: string) => `${PATHS.roadmaps}?tree=${id}`,
  skill: (id: string) => `${PATHS.roadmaps}?skill=${id}`,
  workout: (id: string) => `${PATHS.gym}?workout=${id}`,
};
