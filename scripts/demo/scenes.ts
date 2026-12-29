import type { Page } from '@playwright/test';
import { hideTitle, hold, pause, show, tap, typeSlowly } from './stage.ts';

export interface Scene {
  id: string;
  file: string;
  title: string;
  run: (page: Page, url: string) => Promise<void>;
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

async function openToday(page: Page, url: string, title: string) {
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByText('This is an example with made-up data.').waitFor();
  await hideTitle(page, title);
  await hold(page, 1800);
}

async function today(page: Page, url: string) {
  await openToday(page, url, 'Today');
  await show(page, page.getByText('If only one thing'));
  await show(page, page.getByRole('region', { name: 'Day line' }));
  await show(page, page.getByRole('region', { name: 'Habits' }));
  await tap(page, button(page, 'Water: more'));
  await show(page, page.getByText('4 of 8 glasses'));
  await hold(page, 5600);
}

async function capture(page: Page, url: string) {
  await openToday(page, url, 'Quick add');
  const field = page.getByLabel('Quick add a task');
  await typeSlowly(page, field, 'dentist fri 4:30pm');
  await show(page, page.getByRole('group', { name: 'Plan for' }));
  await tap(page, button(page, 'Add to Friday'));
  await show(page, page.getByRole('status'));
  await tap(page, button(page, 'Friday, 25 December'));
  await show(page, page.getByRole('checkbox', { name: 'Dentist' }));
  await hold(page);
}

async function step(page: Page, url: string) {
  await openToday(page, url, 'A step of a skill');
  await show(
    page,
    page.locator('.hero-main').getByText('Solve 3 prefix sum problems'),
  );
  await tap(page, button(page, 'Done'));
  await show(page, button(page, 'Reopen'));
  await page.goto(`${url}/goals/roadmaps?skill=arrays`);
  await show(
    page,
    page.getByRole('checkbox', { name: 'Solve 3 prefix sum problems' }),
  );
  const closed = page.getByRole('checkbox', {
    name: 'Solve 3 prefix sum problems',
  });
  if ((await closed.getAttribute('aria-checked')) !== 'true')
    throw new Error('The skill step did not close with the task');
  await hold(page, 6400);
}

async function move(page: Page, url: string) {
  await openToday(page, url, 'Move a task');
  await tap(page, button(page, 'Move to another time: Pick up a parcel'));
  await show(page, page.getByRole('list', { name: 'Move to' }));
  await tap(
    page,
    page.getByRole('list', { name: 'Move to' }).getByRole('button').first(),
  );
  await show(page, page.getByRole('status'));
  await show(page, page.getByRole('checkbox', { name: 'Pick up a parcel' }));
  await hold(page, 5600);
}

async function fillSet(
  page: Page,
  exercise: string,
  set: number,
  repsWanted?: string,
) {
  const reps = page.getByLabel(`${exercise}, set ${set}, reps`);
  await show(page, reps);
  const hint = (await reps.getAttribute('placeholder')) ?? '8';
  const value = repsWanted ?? (/^\d+$/.test(hint) ? hint : '8');
  await tap(page, reps);
  await reps.pressSequentially(value, { delay: 80 });
  await pause(page, 400);
  await tap(
    page,
    page.getByRole('checkbox', { name: `${exercise}, set ${set}, done` }),
  );
  const noRest = button(page, 'No rest');
  if (await noRest.isVisible()) await tap(page, noRest);
}

async function workout(page: Page, url: string) {
  await openToday(page, url, 'A planned workout');
  const gym = page.getByRole('region', { name: 'Gym this week' });
  await show(page, gym);
  await tap(page, gym.getByRole('button', { name: 'Start planned workout' }));
  await page.getByRole('region', { name: 'New workout' }).waitFor();
  await show(page, page.getByRole('button', { name: /^Planned as/ }));
  await fillSet(page, 'Pull-ups', 1, '10');
  await fillSet(page, 'Pull-ups', 2);
  await tap(page, button(page, 'Finish the workout'));
  const finish = page.getByRole('group', { name: 'Before finishing' });
  await finish.waitFor();
  const markAll = finish.getByRole('button', {
    name: 'Mark as done and finish',
  });
  if (await markAll.isVisible()) await tap(page, markAll);
  else
    await tap(
      page,
      finish.getByRole('button', { name: 'Finish', exact: true }),
    );
  await page.getByRole('region', { name: 'Workout', exact: true }).waitFor();
  await pause(page);
  await page.goto(url);
  await show(page, page.getByRole('checkbox', { name: 'Workout: upper body' }));
  const task = page.getByRole('checkbox', { name: 'Workout: upper body' });
  if ((await task.getAttribute('aria-checked')) !== 'true')
    throw new Error('The planned workout task stayed open');
  await show(page, page.getByRole('region', { name: 'Habits' }));
  await show(page, page.getByText('From Gym'));
  await hold(page);
}

export const SCENES: Scene[] = [
  { id: 'today', file: '01-today.mp4', title: 'Today', run: today },
  { id: 'capture', file: '02-capture.mp4', title: 'Quick add', run: capture },
  { id: 'step', file: '03-step.mp4', title: 'A step of a skill', run: step },
  { id: 'move', file: '04-move.mp4', title: 'Move a task', run: move },
  {
    id: 'workout',
    file: '05-workout.mp4',
    title: 'A planned workout',
    run: workout,
  },
];
