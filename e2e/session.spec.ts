import {
  button,
  expect,
  noSideScroll,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// The time stands still until a test moves it, as if the phone had been locked.
const at = (time: string, day = '24') =>
  new Date(`2026-12-${day}T${time}:00+03:00`);
const later = (from: Date, seconds: number) =>
  new Date(from.getTime() + seconds * 1000);

const set = (id: string, reps: number | null = null, completed = false) => ({
  id,
  reps,
  loadKg: null,
  completed,
});
const item = (id: string, exercise: string, sets: object[]) => ({
  id,
  exercise,
  sets,
});
interface Stored {
  workouts: {
    done: boolean;
    date: string;
    minutes?: number;
    clock?: object;
    rest?: object;
    items: { groupId?: string; sets: { id: string }[] }[];
  }[];
}
const stored = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

// An unfinished workout, with a clock if it has a start
async function seed(page: Page, items: object[], start?: Date) {
  await page.clock.setFixedTime(start ?? at('18:00'));
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  const workout = {
    id: 'own-w',
    date: '2026-12-24',
    name: 'Upper',
    done: false,
    items,
    ...(start && { clock: { startedAt: start.getTime(), pausedMs: 0 } }),
  };
  await putPlan(
    page,
    JSON.stringify({ ...(await stored(page)), workouts: [workout] }),
  );
  await page.goto('/gym');
}

const clock = (page: Page) => region(page, 'Workout clock');
const time = (page: Page) => clock(page).getByRole('timer').first();
const done = (page: Page, name: string) =>
  page.getByRole('checkbox', { name: `${name}, done`, exact: true });

test('a session with a pause takes 55 minutes and is recorded once', async ({
  page,
}) => {
  await page.clock.setFixedTime(at('18:00'));
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect(region(page, 'New workout')).toBeFocused();
  await expect(clock(page)).toContainText('From 18:00');
  await page.getByLabel('Pull-ups, set 1, reps').fill('5');
  await done(page, 'Pull-ups, set 1').click();
  const before = await storedPlan(page);
  await page.clock.setFixedTime(at('18:20'));
  await expect(time(page)).toHaveText('20:00');
  expect(await storedPlan(page)).toBe(before); // ticking stores nothing

  await button(page, 'Pause the workout').click();
  await expect(clock(page)).toContainText('Paused');
  await page.clock.setFixedTime(at('18:25'));
  await page.reload();
  await expect(time(page)).toHaveText('20:00');
  await button(page, 'Go on with the workout').click();
  await page.reload();
  await expect(time(page)).toHaveText('20:00');

  await page.clock.setFixedTime(at('19:00'));
  await expect(time(page)).toHaveText('55:00');
  await button(page, 'Finish the workout').click();
  const ask = page.getByRole('group', { name: 'Before finishing' });
  await expect(ask).toContainText('Done: 1 set of 1 exercise.');
  await expect(page.getByLabel('How long it took, min')).toHaveValue('55');
  // Twice on the same button, before the page has changed
  await button(page, 'Finish').evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await expect(region(page, 'Workout')).toContainText('It took 55 min');
  await expect(clock(page)).toHaveCount(0);
  await expect
    .poll(async () => (await stored(page)).workouts.at(-1))
    .toMatchObject({ done: true, minutes: 55 });
  const plan = await stored(page);
  expect(plan.workouts.filter((w) => w.date === '2026-12-24')).toHaveLength(1);
  expect(plan.workouts.at(-1)).not.toHaveProperty('clock');
  await page.reload();
  await expect(region(page, 'Workout')).toBeVisible();
  await expect(clock(page)).toHaveCount(0);
});

test('the rest goes on while the page sleeps', async ({ page }) => {
  const start = at('18:00');
  await seed(
    page,
    [item('i', 'Dips', [set('a', 8), set('b', 8), set('c')])],
    start,
  );
  const offer = page.getByRole('group', { name: 'Start rest' });
  const rest = page.getByRole('group', { name: 'Rest', exact: true });
  await expect(offer).toHaveCount(0);
  await done(page, 'Dips, set 1').click();
  await expect(clock(page)).toContainText('Dips, set 2');
  await button(page, 'Rest for 90 seconds').click();
  await expect(rest).toContainText('1:30');
  await expect(button(page, 'Skip')).toBeFocused();

  await page.clock.setFixedTime(later(start, 75));
  await page.reload();
  await expect(rest).toContainText('0:15');
  await button(page, '15 seconds more').click();
  await expect(rest).toContainText('0:30');
  await button(page, 'Pause the workout').click();
  await page.clock.setFixedTime(later(start, 600));
  await expect(rest).toContainText('0:30');
  await button(page, 'Go on with the workout').click();
  await expect(rest).toContainText('0:30');
  await page.clock.setFixedTime(later(start, 640));
  await expect(rest).toContainText('Rest is over');
  await expect(clock(page).locator('[aria-live]')).toHaveText('Rest is over');

  // The next set ends the old rest, and taking its mark away ends the new one.
  await done(page, 'Dips, set 2').click();
  await expect(rest).toHaveCount(0);
  await button(page, 'Rest for 60 seconds').click();
  await done(page, 'Dips, set 2').click();
  await expect(rest).toHaveCount(0);

  await done(page, 'Dips, set 2').click();
  await button(page, 'Rest for 120 seconds').click();
  await button(page, 'Remove: Dips, set 2').click();
  await expect(rest).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(rest).toContainText('2:00');
  expect(await noSideScroll(page)).toBe(true);
});

test('a superset of 3 and 2 sets goes in turns', async ({ page }) => {
  const sets = (id: string, count: number) =>
    Array.from({ length: count }, (_, i) => set(`${id}${i}`, 8));
  await seed(
    page,
    [
      item('a', 'Dips', sets('a', 3)),
      item('x', 'Squats', sets('x', 1)),
      item('b', 'Pull-ups', sets('b', 2)),
    ],
    at('18:00'),
  );
  await button(page, 'Dips: superset').click();
  await button(page, 'With Pull-ups').click();
  const names = page.locator('.exercises > li b');
  await expect(names).toHaveText(['Dips', 'Pull-ups', 'Squats']);
  await expect(page.getByText('Superset with Pull-ups')).toBeVisible();

  const offer = page.getByRole('group', { name: 'Start rest' });
  const next = clock(page).locator('.session-next');
  for (const [name, then, rests] of [
    ['Dips, set 1', 'Pull-ups, set 1', false],
    ['Pull-ups, set 1', 'Dips, set 2', true],
    ['Dips, set 2', 'Pull-ups, set 2', false],
    ['Pull-ups, set 2', 'Dips, set 3', true],
    ['Dips, set 3', 'Squats, set 1', true],
  ] as const) {
    await done(page, name).click();
    await expect(next).toContainText(then);
    await expect(offer).toHaveCount(rests ? 1 : 0);
  }

  // What is done folds and can still be corrected.
  const fold = button(page, 'Sets: Dips');
  await expect(fold).toBeFocused();
  await expect(page.getByLabel('Dips, set 1, reps')).toHaveCount(0);
  await expect(page.locator('[data-item=a]')).toContainText('8 / 8 / 8');
  await fold.click();
  await page.getByLabel('Dips, set 1, reps').fill('9');
  await next.click();
  await expect(page.getByLabel('Squats, set 1, reps')).toBeFocused();

  await button(page, 'Dips: split the superset').click();
  await expect(page.getByText('Superset with')).toHaveCount(0);
  await button(page, 'Undo').waitFor({ state: 'detached' });
  await expect
    .poll(async () => (await stored(page)).workouts[0]?.items)
    .toMatchObject([
      { sets: [{ reps: 9 }, { reps: 8 }, { reps: 8 }] },
      { sets: [{ reps: 8 }, { reps: 8 }] },
      { sets: [{ reps: 8 }] },
    ]);
  const plan = await stored(page);
  expect(plan.workouts[0]?.items.some((i) => i.groupId)).toBe(false);
});

test('a clock left on overnight does not decide the length', async ({
  page,
}) => {
  await seed(page, [item('i', 'Dips', [set('a', 8, true)])], at('23:40'));
  await page.clock.setFixedTime(at('09:00', '25'));
  await page.reload();
  await expect(time(page)).toHaveText('9:20:00');
  await button(page, 'Finish the workout').click();
  const minutes = page.getByLabel('How long it took, min');
  await expect(minutes).toHaveValue('');
  await expect(page.getByText('The clock ran for 9 h 20 min')).toBeVisible();
  await minutes.fill('45');
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).toContainText(
    'Upper, Thu, 24 December',
  );
  await expect(region(page, 'Workout')).toContainText('It took 45 min');
});

test('a past workout and an older draft have no clock', async ({ page }) => {
  await seed(page, [item('i', 'Dips', [set('a', 8, true)])]);
  await expect(clock(page)).toHaveCount(0);
  await expect(page.getByLabel('Dips, set 1, reps')).toBeVisible();
  await button(page, 'Finish the workout').click();
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).not.toContainText('It took');

  await page.locator('.gym-more summary').click();
  await button(page, 'Log past workout').click();
  await expect(region(page, 'New workout')).toBeFocused();
  await expect(clock(page)).toHaveCount(0);
  await page.getByLabel('Day of the workout').fill('2026-12-20');
  await page.getByLabel('Dips, set 1, reps').fill('7');
  await done(page, 'Dips, set 1').click();
  await expect(page.getByRole('group', { name: 'Start rest' })).toHaveCount(0);
  await page.getByLabel('How long it took, min').fill('40');
  await button(page, 'Discard').click();
  await expect(page.getByRole('status')).toContainText('discarded');
  await button(page, 'Undo').click();
  await button(page, 'Finish the workout').click();
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).toContainText('Sun, 20 December');
  await expect(region(page, 'Workout')).toContainText('It took 40 min');
});

test('a session leaves the focus timer alone', async ({ page }) => {
  await page.clock.setFixedTime(at('18:00'));
  await page.goto('/');
  await button(page, 'Start focus').click();
  const focus = () =>
    page.evaluate(() =>
      Object.entries(localStorage).filter(([key]) => key.endsWith(':focus')),
    );
  const running = await focus();
  expect(running).toHaveLength(1);
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await button(page, 'Pause the workout').click();
  await button(page, 'Discard').click();
  expect(await focus()).toEqual(running);
});
