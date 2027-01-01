import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  openDaySummary,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Thursday 24 December: the week so far is 21–24 December
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const at = (day: string, time: string) =>
  new Date(`${day}T${time}:00+03:00`).getTime();
const task = (id: string, extra: object = {}) => ({
  id: `own-${id}`,
  title: id,
  date: '2026-12-22',
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const entry = (
  id: string,
  day: string,
  [from, to]: [string, string],
  extra: object = {},
) => ({
  id: `own-${id}`,
  project: null,
  note: id,
  date: day,
  start: at(day, from),
  end: at(day, to),
  ...extra,
});
const PARTS = {
  projects: [
    {
      id: 'own-p',
      name: 'Clinic',
      client: '',
      color: '#2a78a0',
      rate: null,
      currency: 'USD',
      archived: false,
    },
  ],
  tasks: [
    task('Rota', { project: 'own-p', minutes: 120, done: true }),
    task('Letters', { minutes: 30 }),
    task('Last week', { date: '2026-12-15', minutes: 30, done: true }),
  ],
  time: [
    entry('Rota work', '2026-12-22', ['10:00', '11:00'], { project: 'own-p' }),
    entry('Night', '2026-12-23', ['12:00', '12:45']),
    entry('Old', '2026-12-15', ['12:00', '13:00']),
  ],
  focus: [
    {
      id: 'own-f',
      date: '2026-12-22',
      minutes: 25,
      start: at('2026-12-22', '10:20'),
      end: at('2026-12-22', '10:45'),
    },
  ],
};

async function seed(page: Page, parts: object = PARTS) {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  await putPlan(page, JSON.stringify({ ...plan, habits: [], ...parts }));
  await page.reload();
}
const group = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Reports' }).getByRole('button', { name });

test('opens from the day and the review with their period', async ({
  page,
  isMobile,
}) => {
  await seed(page);
  if (isMobile) await openDaySummary(page);
  await page.getByRole('link', { name: 'Insights' }).first().click();
  await expect(heading(page, 'Insights')).toBeVisible();
  await expect(page).toHaveURL(/day=2026-12-24/);

  await page.goto('/planner/review?day=2026-12-21');
  await page.getByRole('link', { name: 'Insights for this week' }).click();
  await expect(page.getByLabel('Period', { exact: true })).toHaveValue('week');
  // Four days of this week against the same four of the last one
  await expect(page.getByText(/21 December – 24 December 2026/)).toContainText(
    'compared with 14 December – 17 December 2026',
  );
});

test('a period holds only its own entries', async ({ page }) => {
  await seed(page);
  await page.goto('/insights?period=week');
  const done = region(page, 'Tasks done');
  await expect(done).toContainText('1 of 2');
  await done.getByRole('button').click();
  const dialog = page.getByRole('dialog', { name: 'Tasks done' });
  await expect(dialog).toContainText('Rota');
  await expect(dialog).not.toContainText('Last week');
  // It was done before the history began, so no moment is made up.
  await expect(dialog).toContainText('done, when is not known');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await button(page, 'Previous period').click();
  await expect(done).toContainText('1 of 1');
  await page
    .locator('.missing-facts summary')
    .filter({ hasText: 'Put off' })
    .click();
  await expect(region(page, 'Put off')).toContainText('Not enough data');
});

test('focus is a part of the work and adds no minutes', async ({ page }) => {
  await seed(page);
  await page.goto('/insights?period=week&group=time');
  const compared = region(page, 'Planned and actual time');
  await expect(compared.getByRole('row', { name: /^Clinic/ })).toContainText(
    '2 h1 h25 min of focus−1 h',
  );
  await expect(compared.getByRole('row', { name: /^Total/ })).toContainText(
    '1 h 45 min',
  );
  await expect(compared).toContainText('Current plan');
  await expect(region(page, 'Focus')).toContainText('25 min');
});

test('an entry is corrected in Work and Back keeps the report', async ({
  page,
}) => {
  await seed(page);
  await page.goto('/insights?period=week&group=time');
  await page.getByLabel('Project', { exact: true }).selectOption('Clinic');
  await expect(region(page, 'Time spent')).toContainText('1 h');
  await button(page, 'Clinic').click();
  await page
    .getByRole('dialog', { name: 'Clinic' })
    .getByRole('link', { name: /Rota work/ })
    .click();
  await expect(page).toHaveURL(/work\/time/);
  // By name: the report and its own dialog stay for a moment after the address.
  await expect(page.getByRole('dialog', { name: 'Time entry' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(heading(page, 'Insights')).toBeVisible();
  await expect(page.getByLabel('Project', { exact: true })).toHaveValue(
    'own-p',
  );
  await expect(page.getByLabel('Period', { exact: true })).toHaveValue('week');
  await expect(page.getByRole('dialog', { name: 'Clinic' })).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Reset filters').click();
  await expect(region(page, 'Time spent')).toContainText('1 h 45 min');
});

test('a report that is being left does not write over the next address', async ({
  page,
}) => {
  await seed(page);
  await page.goto('/insights?period=week&group=time');
  await button(page, 'Clinic').click();
  const report = page.getByRole('dialog', { name: 'Clinic' });
  await expect(report).toBeVisible();
  // Closes the old dialog after the address has changed and before the new page
  // is drawn, as a quick Escape does.
  await page.evaluate(() => {
    const push = history.pushState.bind(history);
    history.pushState = (...args) => {
      push(...args);
      queueMicrotask(() =>
        document
          .querySelector<HTMLElement>('dialog [aria-label="Close"]')
          ?.click(),
      );
    };
  });
  await report.getByRole('link', { name: /Rota work/ }).click();
  await expect(page.getByRole('dialog', { name: 'Time entry' })).toBeVisible();
  await expect(page).toHaveURL(/work\/time\?.*entry=own-Rota/);

  // The page also opens with a slash at the end, and its filters work there.
  await page.goto('/insights/?period=week');
  await group(page, 'Time').click();
  await expect(page).toHaveURL(/group=time/);
});

test('overlapping entries are named before the net time', async ({ page }) => {
  await seed(page, {
    ...PARTS,
    time: [
      entry('One', '2026-12-22', ['10:00', '11:00']),
      entry('Two', '2026-12-22', ['10:30', '11:30']),
    ],
  });
  await page.goto('/insights?period=week&group=time');
  const compared = region(page, 'Planned and actual time');
  await expect(compared.getByRole('note')).toContainText(
    '30 min too long, without that it is 1 h 30 min',
  );
  await button(page, 'Overlapping entries: 1').click();
  await expect(
    page.getByRole('dialog', { name: 'Overlapping entries' }),
  ).toContainText('30 min together with Two');
});

test('an empty plan is told from zero', async ({ page }) => {
  await seed(page, {});
  await page.goto('/insights?period=30');
  await expect(region(page, 'Tasks done')).toContainText('No plan');
  await group(page, 'Time').click();
  await expect(region(page, 'Time spent')).toContainText('Nothing tracked');
  await group(page, 'Lifestyle').click();
  await expect(region(page, 'Average weight')).toContainText('No measurements');
  await page.goto('/insights?period=month&day=2027-05-01');
  await expect(page.getByText('This period has not begun yet')).toBeVisible();
});

test('every group fits the screen in every period', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.setViewportSize({ width: 360, height: 740 });
  for (const period of ['7', 'year'])
    for (const name of ['productivity', 'time', 'goals', 'lifestyle']) {
      await page.goto(`/insights?period=${period}&group=${name}`);
      await expect(page.locator('.insights-since')).toBeVisible();
      expect(await noSideScroll(page), `${period} ${name}`).toBe(true);
    }
});

test('a workout and a focus session know their length and task', async ({
  page,
}) => {
  await seed(page, {
    ...PARTS,
    tasks: [task('Read', { date: '2026-12-24' })],
    workouts: [
      {
        id: 'own-w',
        date: '2026-12-24',
        name: 'Legs',
        done: false,
        items: [],
      },
    ],
  });
  const chosen = page.getByLabel('Task to focus on');
  await chosen.selectOption('Read');
  await expect(chosen).toHaveValue('own-Read');
  await page.goto('/gym');
  await page.getByLabel('How long it took, min').fill('75');
  await expect
    .poll(async () => (await storedPlan(page))?.includes('"minutes":75'))
    .toBe(true);
});
