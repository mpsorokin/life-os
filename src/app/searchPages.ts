import { PATHS } from '@/shared/config/index.ts';

// A page inside a section of the menu, or without a place there
export interface Page {
  kind: 'page';
  id: string; // its address
  title: string;
  about: string; // where it is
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
  words: `${title} ${words}`.toLowerCase(),
});

export const PAGES: Page[] = [
  page(PATHS.hours, 'Planner', 'Hours', 'week'),
  page(PATHS.month, 'Planner', 'Month', 'calendar'),
  page(PATHS.year, 'Planner', 'Year', 'calendar'),
  page(PATHS.inbox, 'Planner', 'Inbox', 'someday'),
  page(PATHS.review, 'Planner', 'Weekly review'),
  page(PATHS.templates, 'Planner', 'Templates', 'days weeks'),
  page(PATHS.projects, 'Work', 'Projects', 'clients'),
  page(PATHS.time, 'Work', 'Time', 'tracking timer report'),
  page(PATHS.invoices, 'Work', 'Invoices', 'bills'),
  page(PATHS.roadmaps, 'Goals', 'Roadmaps', 'skills tree'),
  page(PATHS.milestones, 'Goals', 'Milestones'),
  page(PATHS.habits, 'Lifestyle', 'Habits'),
  page(PATHS.weight, 'Lifestyle', 'Weight', 'body'),
  page(PATHS.nutrition, 'Lifestyle', 'Nutrition', 'food calories meals'),
  page(PATHS.exercises, 'Gym', 'Exercises'),
  page(PATHS.workoutTemplates, 'Gym', 'Templates', 'workouts programs'),
  {
    ...{ kind: 'page', id: PATHS.insights, title: 'Insights', done: false },
    about: 'Plan and fact, time, goals and habits over a period',
    words: 'insights reports statistics planned vs actual',
  },
];

// By the beginning of a word, and last in the list: a task matters more.
export function pagesFor(query: string): Page[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return PAGES.filter(
    (one) =>
      query.trim().length > 2 &&
      words.every((word) => ` ${one.words}`.includes(` ${word}`)),
  );
}
