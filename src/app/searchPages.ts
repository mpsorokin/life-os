import { courseStore } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';

// A page inside a section of the menu, or without a place there
export interface Page {
  kind: 'page';
  id: string; // its address
  title: string;
  about: string; // where it is
  section: string; // tells apart pages of one name, not enough to find one
  words: string; // what else it is found by
  done: false;
}

const page = (
  id: string,
  section: string,
  title: string,
  words = '',
): Page => ({
  ...{ kind: 'page', id, title, done: false },
  about: `${section} → ${title}`,
  section: section.toLowerCase(),
  words: `${title} ${words}`.toLowerCase(),
});

export const PAGES: Page[] = [
  page(PATHS.hours, 'Planner', 'Hours', 'week'),
  page(PATHS.month, 'Planner', 'Month', 'calendar'),
  page(PATHS.year, 'Planner', 'Year', 'calendar'),
  page(PATHS.inbox, 'Planner', 'Inbox', 'someday'),
  page(PATHS.review, 'Planner', 'Weekly review'),
  page(PATHS.templates, 'Planner', 'Templates', 'days weeks'),
  page(PATHS.work, 'Planner', 'Work', 'board kanban'),
  page(PATHS.projects, 'Planner → Work', 'Projects', 'clients'),
  page(PATHS.time, 'Planner → Work', 'Time', 'tracking timer report'),
  page(PATHS.invoices, 'Planner → Work', 'Invoices', 'bills'),
  page(PATHS.roadmaps, 'Goals', 'Roadmaps', 'skills tree'),
  page(PATHS.milestones, 'Goals', 'Milestones'),
  page(PATHS.course, 'Goals', 'Python course', 'lessons repeats interview'),
  page(PATHS.habits, 'Lifestyle', 'Habits'),
  page(PATHS.gym, 'Lifestyle', 'Gym', 'journal'),
  page(PATHS.weight, 'Lifestyle', 'Weight', 'body'),
  page(PATHS.nutrition, 'Lifestyle', 'Nutrition', 'food calories meals'),
  page(PATHS.exercises, 'Lifestyle → Gym', 'Exercises'),
  page(
    PATHS.workoutTemplates,
    'Lifestyle → Gym',
    'Templates',
    'workouts programs',
  ),
  {
    ...{ kind: 'page', id: PATHS.insights, title: 'Insights', done: false },
    about: 'Plan and fact, time, goals and habits over a period',
    section: '',
    words: 'insights reports statistics planned vs actual',
  },
];

// By the beginning of a word, and last in the list: a task matters more. The section
// counts next to a word of the page: “gym templates” finds the templates, “gym” the journal.
export function pagesFor(query: string): Page[] {
  if (query.trim().length < 3) return [];
  const words = query
    .toLowerCase()
    .split(/[\s→]+/)
    .filter(Boolean);
  const has = (text: string, word: string) => ` ${text}`.includes(` ${word}`);
  const hasCourse = courseStore.get().plan;
  const matches = PAGES.filter(
    (one) =>
      (one.id !== PATHS.course || hasCourse) &&
      words.some((word) => has(one.words, word)) &&
      words.every((word) => has(`${one.section} ${one.words}`, word)),
  );
  // An exact page name wins over a prefix in a keyword (Work and workouts).
  const exact = matches.filter(
    (one) => one.title.toLowerCase() === words.join(' '),
  );
  return exact.length ? exact : matches;
}
