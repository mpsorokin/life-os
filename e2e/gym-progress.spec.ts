import {
  button,
  expect,
  noSideScroll,
  NOW,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Thursday 24 December
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const press = (
  id: string,
  date: string,
  loadKg: number | null,
  extra: object = {},
) => ({
  id: `own-${id}`,
  date,
  name: id,
  done: true,
  items: [
    {
      id: `own-${id}-0`,
      exerciseId: 'bench-press',
      exercise: 'Bench press',
      sets: [8, 6].map((reps, i) => ({
        id: `own-${id}-0-${i}`,
        reps,
        loadKg,
        completed: true,
      })),
    },
  ],
  ...extra,
});
const HISTORY = [
  press('First', '2026-11-20', 40),
  press('Second', '2026-12-10', 45),
  press('Third', '2026-12-22', 45),
  press('Open', '2026-12-23', 60, { done: false }),
];

async function seed(page: Page, workouts: object[], path: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  await putPlan(page, JSON.stringify({ ...plan, workouts }));
  await page.goto(path);
}

test('the dashboard opens the archive, links to results and filters both charts', async ({
  page,
}) => {
  await seed(page, HISTORY.slice(0, 3), '/gym');
  const overview = region(page, 'Training overview');
  await expect(
    overview.getByRole('button', { name: /Workouts/ }),
  ).toContainText('3');
  await overview.getByRole('button', { name: /Volume/ }).click();
  await expect(overview.getByRole('img')).toHaveAccessibleName(
    'Volume by week',
  );
  await overview.getByText('Show as a table').click();
  await expect(region(page, 'Training totals by period')).toContainText(
    '630 kg',
  );
  await overview.getByText('Show as a table').click();
  const progress = region(page, 'Exercise progress');
  await progress.getByRole('button', { name: 'Volume' }).click();
  await expect(
    progress.getByRole('row', { name: /Bench press/ }),
  ).toContainText('630 kg');
  await progress.getByRole('link', { name: /Bench press/ }).click();
  await expect(page).toHaveURL(
    '/gym/exercises?exercise=bench-press&metric=volume',
  );
  await page.goBack();
  await page.getByLabel('Dashboard period').selectOption('custom');
  await page.getByLabel('From').fill('2026-12-01');
  await expect(
    overview.getByRole('button', { name: /Workouts/ }),
  ).toContainText('2');
  expect(await noSideScroll(page)).toBe(true);
  await progress
    .getByRole('link', { name: /630 kg/ })
    .last()
    .click();
  await expect(region(page, 'Workout')).toContainText('Second');
});

test('an exercise shows its progress and leads to the workout', async ({
  page,
}) => {
  await seed(page, HISTORY, '/gym/exercises?exercise=bench-press');
  const progress = region(page, 'Progress');
  const best = progress.getByRole('link', { name: /Best so far/ });
  // By weight, as it has one. The unfinished 60 kg count nowhere.
  await expect(best).toHaveText('Best so far45 kg10 Dec 2026');
  await expect(best).toHaveAttribute('title', 'Set 1, 8 reps');
  await expect(
    progress.getByRole('img', {
      name: 'Heaviest set per workout, from 40 kg to 45 kg',
    }),
  ).toBeVisible();
  await expect(progress).toContainText('5 kg more than in the 4 weeks before');
  const all = page.getByRole('table', { name: 'Results by workout' });
  await expect(all.locator('tbody tr')).toHaveText([
    /^22 Dec 2026Third.*45 kgMatched best$/,
    /^10 Dec 2026Second.*45 kgNew record$/,
    /^20 Nov 2026First.*40 kgStarting point$/,
  ]);
  await expect(all.getByText('New record')).toHaveAttribute(
    'title',
    'Previous best: 40 kg',
  );
  expect(await noSideScroll(page)).toBe(true);

  // The choice is in the address, so Back returns to it.
  await progress.getByRole('button', { name: 'Volume' }).click();
  await expect(best).toContainText('630 kg');
  await expect(best).toHaveAttribute('title', 'In 2 sets');
  await expect(all.locator('tbody tr').first()).toContainText('630 kg');
  await best.click();
  await expect(page).toHaveURL('/gym?workout=own-Second');
  await expect(region(page, 'Workout')).toContainText('8 × 45 kg');
  await page.goBack();
  await expect(
    progress.getByRole('button', { name: 'Volume' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('without weights there are the reps, and nothing to compare', async ({
  page,
}) => {
  await seed(
    page,
    [press('Only', '2026-12-22', null)],
    '/gym/exercises?exercise=bench-press',
  );
  const progress = region(page, 'Progress');
  await expect(progress).toContainText('8 reps');
  await expect(
    progress.getByRole('img', { name: /from 8 reps to 8 reps/ }),
  ).toBeVisible();
  await progress.getByRole('button', { name: 'Load' }).click();
  await expect(progress).toContainText('No weights that can be compared');
});

test('unconfirmed sessions still show reps and the full history', async ({
  page,
}) => {
  const workouts = Array.from({ length: 12 }, (_, i) => {
    const workout = press(String(i), '2026-12-20', 45);
    return {
      ...workout,
      items: workout.items.map((item) => ({ ...item, loadUnclear: true })),
    };
  });
  await seed(page, workouts, '/gym/exercises?exercise=bench-press');
  const table = page.getByRole('table', { name: 'Results by workout' });
  await expect(
    region(page, 'Progress').getByRole('img', {
      name: /Total reps per workout.*14 reps/,
    }),
  ).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(10);
  await expect(table.locator('tbody tr').first()).toContainText('14 reps');
  await expect(table).not.toContainText('New record');
  await button(page, 'Show more (2 left)').click();
  await expect(table.locator('tbody tr')).toHaveCount(12);
  await button(page, 'Volume').click();
  await expect(table).not.toContainText('630 kg');
  await expect(table.locator('tbody tr')).toHaveCount(12);
});

test('one rep is estimated and stored nowhere', async ({ page }) => {
  await seed(page, HISTORY, '/gym/exercises?exercise=bench-press');
  const before = await storedPlan(page);
  await page.getByText('Estimate a one-rep max').click();
  await page.getByLabel('Weight of the set, kg').fill('60');
  const reps = page.getByLabel('Reps of the set, 1 to 10');
  await reps.fill('5');
  await expect(page.getByText(/by Epley/)).toHaveText(
    'About 70 kg by Epley, 67.5 kg by Brzycki',
  );
  await reps.fill('12');
  await reps.blur();
  await expect(page.getByRole('alert')).toContainText('from 1 to 10');
  await expect(page.getByText(/by Epley/)).toHaveCount(0);
  await reps.fill('1');
  await expect(page.getByText(/the answer itself/)).toContainText('60 kg');
  expect(await noSideScroll(page)).toBe(true);
  expect(await storedPlan(page)).toBe(before);
});

test('Insights compares the workouts of the chosen period', async ({
  page,
}) => {
  await seed(page, HISTORY, '/insights?period=30&group=lifestyle');
  const workouts = region(page, 'Workouts');
  await expect(workouts.getByRole('row', { name: /^Sets/ })).toHaveText(
    'Sets42+2',
  );
  await expect(workouts.getByRole('row', { name: /^Volume/ })).toHaveText(
    'Volume1260 kg560 kg+700 kg',
  );
  await expect(
    workouts.getByRole('img', { name: 'workouts on 2 of 30 days' }),
  ).toBeVisible();
  await expect(
    region(page, 'Muscle groups').getByRole('listitem'),
  ).toContainText('4 sets+2, 2 before');

  const exercises = region(page, 'Exercises');
  await exercises.getByRole('button', { name: 'Load' }).click();
  await expect(page).toHaveURL(/metric=load/);
  const row = exercises.getByRole('row', { name: /^Bench press/ });
  await expect(row).toContainText('+5 kgNew record');
  await button(page, 'Personal records: 1').click();
  const dialog = page.getByRole('dialog', { name: 'Personal records' });
  await expect(dialog).toContainText('Bench press: 45 kg');
  await expect(dialog).toContainText('Set 1, 8 reps. 40 kg before');
  await dialog.getByRole('link').click();
  await expect(page).toHaveURL('/gym?workout=own-Second');
  await page.goBack();
  await page.keyboard.press('Escape');

  // Another period changes all of it. Two of these seven days had no workout before.
  await page.getByLabel('Period', { exact: true }).selectOption('7 days');
  await expect(workouts.getByRole('row', { name: /^Sets/ })).toHaveText(
    'Sets2–No comparison',
  );
  await expect(row).toContainText('No comparison');
  await expect(button(page, 'Personal records: 0')).toBeVisible();
  await page.getByLabel('Direction').selectOption('Personal');
  await expect(workouts).toHaveCount(0);
  await expect(page.getByText(/Workouts belong to Gym/)).toBeVisible();
});

test('last time is copied into a draft and can be taken back', async ({
  page,
}) => {
  await seed(page, HISTORY.slice(0, 3), '/gym');
  await button(page, 'Start without a plan').click();
  await expect(region(page, 'New workout')).toBeFocused();
  const reps = (n: number) => page.getByLabel(`Bench press, set ${n}, reps`);
  await reps(1).fill('9');
  await button(page, 'Bench press: copy last time').click();
  await expect(reps(1)).toHaveValue('9');
  await expect(reps(2)).toHaveValue('6');
  await expect(page.getByLabel('Bench press, set 2, weight, kg')).toHaveValue(
    '45',
  );
  // Nothing is done by itself.
  await expect(
    page.getByRole('checkbox', { name: 'Bench press, set 2, done' }),
  ).toHaveAttribute('aria-checked', 'false');
  await expect(button(page, 'Bench press: copy last time')).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(reps(2)).toHaveValue('');
});
