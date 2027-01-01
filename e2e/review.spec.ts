import {
  button,
  expect,
  heading,
  noSideScroll,
  openWeekFold,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// The review of the week of 21–27 December
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const SUNDAY = new Date('2026-12-27T19:00:00+03:00');
const MONDAY = new Date('2026-12-28T09:00:00+03:00');
const NEXT = '2026-12-28';

interface Task {
  id: string;
  title: string;
  date: string | null;
  week?: string;
  someday?: boolean;
  done: boolean;
}
interface Stored {
  tasks: Task[];
  reviews: { id: string; result: { tasks: unknown }; finished?: unknown }[];
  priorities: Record<string, string[]>;
}
const plan = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;
const task = (id: string, title: string, extra: object = {}) => ({
  id: `own-${id}`,
  title,
  date: '2026-12-23',
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});

// The user's own plan with these parts, without habits
async function seed(page: Page, now: Date, parts: object) {
  await page.clock.setFixedTime(now);
  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  await putPlan(
    page,
    JSON.stringify({ ...(await plan(page)), habits: [], ...parts }),
  );
  await page.reload();
}
const thirtyOne = Array.from({ length: 31 }, (_, i) =>
  task(`t${i}`, `Task ${i + 1}`, { done: i < 24 }),
);
const offer = (page: Page) => region(page, 'Weekly review');

test('the review reminder sits below Planner and leaves navigation in place in Work', async ({
  page,
}) => {
  await seed(page, MONDAY, { tasks: [task('banner', 'Think')] });
  await page.goto('/planner');
  await expect(offer(page)).toBeVisible();
  const planner = page.getByRole('navigation', { name: 'Planner view' });
  await page.evaluate(() => document.fonts.ready);
  const before = await planner.boundingBox();
  expect((await offer(page).boundingBox())?.y).toBeGreaterThan(before?.y ?? 0);
  await page.getByRole('link', { name: /^(Open )?Work$/ }).click();
  await expect(heading(page, 'Board')).toBeVisible();
  await expect(offer(page)).toHaveCount(0);
  await expect(planner).toHaveCount(0);
  await expect(
    page.getByRole('navigation', { name: 'Work view' }),
  ).toBeVisible();
});

const what = (page: Page, title: string) =>
  page.getByLabel(`What to do: ${title}`, { exact: true });
const step = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Steps of the review' })
    .getByRole('button', { name });

test('the week keeps 24 of 31 after the rest is moved', async ({ page }) => {
  await seed(page, MONDAY, { tasks: thirtyOne });
  await offer(page).getByRole('button', { name: 'Start' }).click();
  await expect(heading(page, 'Weekly review')).toBeVisible();
  const results = region(page, 'Results');
  await expect(results.getByRole('row', { name: /^Tasks done/ })).toContainText(
    '24 of 31',
  );
  await expect(results).toContainText('77.4%');
  expect(await noSideScroll(page)).toBe(true);

  await button(page, 'Go on: sort out').click();
  await expect(
    page.getByRole('heading', { name: 'Not done', level: 2 }),
  ).toBeFocused();
  expect(await noSideScroll(page)).toBe(true);
  await page.getByLabel('Choose all').check();
  await button(page, 'Set for 7 tasks').click();
  await what(page, 'Task 25').selectOption('Inbox');
  await expect(region(page, 'What will change')).toContainText(
    'Move 6 tasks, send 1 to the inbox.',
  );
  // Only the draft has changed.
  expect((await plan(page)).tasks.every(({ week }) => !week)).toBe(true);

  await step(page, 'Finish').click();
  await button(page, 'Finish the review').click();
  await expect(region(page, 'Decisions')).toContainText('Moved: 6');
  await expect(results).toContainText('24 of 31');
  const after = await plan(page);
  expect(after.tasks.filter(({ week }) => week === NEXT)).toHaveLength(6);
  expect(after.reviews[0]?.result.tasks).toEqual({ done: 24, total: 31 });

  // It opens as it was finished, and can be taken back at once.
  await button(page, 'Undo').click();
  await expect(button(page, 'Finish the review')).toBeVisible();
  expect((await plan(page)).tasks.every(({ week }) => !week)).toBe(true);
  await button(page, 'Finish the review').click();
  await page.goto('/planner/review');
  await expect(button(page, 'Finish the review')).toHaveCount(0);
  await expect(results).toContainText('24 of 31');
  await page.getByRole('link', { name: /^Open the plan for/ }).click();
  await openWeekFold(page, 'For the week');
  await expect(region(page, 'For the week').getByRole('listitem')).toHaveCount(
    6,
  );
  await expect(offer(page)).toHaveCount(0);
});

test('Sunday and Monday open one review, and a draft waits', async ({
  page,
}) => {
  await seed(page, SUNDAY, { tasks: [task('report', 'Report')] });
  await button(page, 'Later').click();
  await expect(offer(page)).toHaveCount(0);
  await page.goto('/planner/review');
  await expect(page.getByText('21–27 December').first()).toBeVisible();
  await button(page, 'Start the review').click();
  await button(page, 'Go on: sort out').click();
  await what(page, 'Report').selectOption('Remove from plan (to Someday)');

  await page.clock.setFixedTime(MONDAY);
  await page.goto('/');
  await expect(offer(page)).toContainText('is not finished');
  await page.goto('/planner/review');
  await expect(page.getByText('You stopped at step 2 of 4')).toBeVisible();
  await button(page, 'Continue').click();
  await expect(what(page, 'Report')).toHaveValue('someday');
  expect((await plan(page)).reviews).toHaveLength(1);

  await button(page, 'Delete this draft').click();
  await expect(button(page, 'Start the review')).toBeVisible();
  const { tasks, reviews } = await plan(page);
  expect(reviews).toEqual([]);
  expect(tasks).toMatchObject([{ date: '2026-12-23', done: false }]);

  await page.goto('/');
  await button(page, 'Skip this week').click();
  await page.reload();
  await expect(button(page, 'Customize Today')).toBeVisible();
  await expect(offer(page)).toHaveCount(0);
});

test('one repeat moves or is skipped, the series stays', async ({ page }) => {
  const repeat = {
    id: 'own-call',
    rule: { unit: 'week', every: 1, days: [3] },
    start: '2026-12-23',
    until: null,
    skip: [],
    weekly: false,
    task: { title: 'Client call', time: null, dir: 'life' },
  };
  await seed(page, MONDAY, { repeats: [repeat] });
  await page.goto('/planner/review');
  await button(page, 'Start the review').click();
  await step(page, 'Sort out').click();
  await what(page, 'Client call').selectOption('Next week');
  await expect(
    page.getByText('already comes on Wednesday, 30 December'),
  ).toBeVisible();
  await button(page, 'Skip this repeat: Client call').click();
  await expect(what(page, 'Client call')).toHaveValue('skip');
  await step(page, 'Finish').click();
  await button(page, 'Finish the review').click();
  await expect(region(page, 'Decisions')).toContainText('Skipped repeats: 1');
  await page.goto('/planner?day=2026-12-30');
  await expect(page.getByText('Client call')).toHaveCount(1);
});

test('a task done elsewhere has to be chosen again', async ({
  page,
  context,
}) => {
  await seed(page, MONDAY, {
    tasks: [task('one', 'First thing'), task('two', 'Second thing')],
  });
  await page.goto('/planner/review');
  await button(page, 'Start the review').click();
  await step(page, 'Sort out').click();
  await what(page, 'First thing').selectOption('Next week');

  const other = await context.newPage();
  await other.clock.setFixedTime(MONDAY);
  await other.goto('/?day=2026-12-23');
  const done = other.getByRole('checkbox', { name: 'First thing' }).first();
  await done.click();
  await expect(done).toBeChecked();
  await expect
    .poll(
      async () =>
        (await plan(other)).tasks.find(({ id }) => id === 'own-one')?.done,
    )
    .toBe(true);
  await other.close();

  await expect(page.getByText('Done after the review began.')).toBeVisible();
  await expect(what(page, 'First thing')).toHaveValue('');
  await step(page, 'Finish').click();
  await expect(button(page, 'Finish the review')).toBeDisabled();
  await button(page, 'Back to sorting out').click();
  await what(page, 'First thing').selectOption('Leave as is');
  await step(page, 'Finish').click();
  await button(page, 'Finish the review').click();
  await expect(region(page, 'Decisions')).toContainText(
    'Done after the week was counted: 1',
  );
});

test('an empty week leads to the plan of the next one', async ({ page }) => {
  await seed(page, MONDAY, {
    goals: [
      {
        id: 'own-goal',
        year: 2027,
        title: 'Learn to swim',
        why: '',
        color: '#22604f',
        steps: [
          { id: 'own-step', text: 'Find a pool', month: null, done: false },
        ],
      },
    ],
  });
  await expect(offer(page)).toHaveCount(0);
  await page.goto('/planner/review');
  await button(page, 'Plan the next week').click();
  await expect(region(page, 'Goals')).toContainText('Nothing in this week');
  expect(await noSideScroll(page)).toBe(true);

  await button(page, 'Plan for next week: Find a pool').click();
  await region(page, 'Also for the next week')
    .getByLabel('Day: Find a pool')
    .selectOption('Wed, 30 December');
  const three = region(page, 'Top three of the next week');
  await three.getByRole('button', { name: 'Choose a result' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Find a pool/ })
    .click();
  await expect(three).toContainText('Find a pool');
  await page.getByLabel('What helped?').fill('Early mornings');
  await step(page, 'Finish').click();
  await expect(region(page, 'What will change')).toContainText(
    'Add 1 new task, pin 1 result.',
  );
  await button(page, 'Finish the review').click();
  await expect(region(page, 'Notes')).toContainText('Early mornings');
  const { tasks, priorities } = await plan(page);
  expect(tasks).toMatchObject([{ title: 'Find a pool', date: '2026-12-30' }]);
  expect(priorities[NEXT]).toEqual([tasks[0]?.id]);
});

test('any week can be opened, but not one ahead', async ({ page }) => {
  await page.clock.setFixedTime(MONDAY);
  await page.goto('/planner/review?day=2026-12-10');
  await expect(page.getByText('7–13 December')).toBeVisible();
  await button(page, 'Last week').click();
  await expect(page.getByText('21–27 December')).toBeVisible();
  await button(page, 'Next week').click();
  await expect(page.getByText('This week is not over yet')).toBeVisible();
  await expect(button(page, 'Next week')).toBeDisabled();
  await page.goto('/planner/review?day=2027-02-10');
  await expect(page.getByText('has not begun yet')).toBeVisible();
});
