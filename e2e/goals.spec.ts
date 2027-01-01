import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  region,
  saveToday,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const views = (page: Page) =>
  page.getByRole('navigation', { name: 'Goals view' });

test('Goals keeps all five links in place across pages and the interview', async ({
  page,
}) => {
  await page.goto('/goals/course');
  const tabs = views(page);
  const current = tabs.locator('[aria-current]');
  await expect(current).toHaveText('Python');
  await page.evaluate(() => document.fonts.ready);
  const positions = () =>
    tabs
      .getByRole('link')
      .evaluateAll((links) =>
        links.map((link) => link.getBoundingClientRect().toJSON()),
      );
  const initial = await positions();
  expect(initial).toHaveLength(5);
  for (const name of [
    'Milestones',
    'Completed',
    'Overview',
    'Roadmaps',
    'Python',
  ]) {
    await tabs.getByRole('link', { name, exact: true }).click();
    await expect(current).toHaveText(name);
    await expect.poll(positions).toEqual(initial);
    expect(await noSideScroll(page)).toBe(true);
  }
  await button(page, 'Start the interview').click();
  await expect(heading(page, 'Interview')).toBeVisible();
  await expect(current).toHaveText('Python');
  await expect.poll(positions).toEqual(initial);
  const skip = button(page, 'Skip');
  const before = await skip.boundingBox();
  await skip.click();
  await expect(button(page, 'Previous')).toBeEnabled();
  await expect.poll(() => skip.boundingBox()).toEqual(before);
  await page.getByRole('link', { name: 'Pause' }).click();
  await expect(heading(page, 'Python course')).toBeVisible();
  await expect.poll(positions).toEqual(initial);
});

test('the course opens its topic and Back restores the course header', async ({
  page,
}) => {
  await page.goto('/goals/course');
  await page.getByRole('link', { name: 'Go to topic' }).click();
  await expect(page.locator('#topic-1')).toBeFocused();
  await expect(page.locator('#topic-1')).toHaveAttribute(
    'aria-current',
    'location',
  );
  await expect(page.locator('#topic-1')).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL('/goals/course');
  await expect(page.locator('#topic-1')).not.toHaveAttribute(
    'aria-current',
    'location',
  );
  await expect(views(page)).toBeInViewport();
});

const addGoal = async (page: Page, title: string) => {
  await page.goto('/goals');
  await button(page, 'Add goal').click();
  await page.getByLabel('What I want').fill(title);
};
const tasksCalled = async (page: Page, title: string) => {
  const data = JSON.parse((await storedPlan(page)) ?? '{}') as {
    tasks: { title: string }[];
  };
  return data.tasks.filter((task) => task.title === title).length;
};

test('a roadmap goal: a step is planned once and closed on Today', async ({
  page,
}) => {
  await page.goto('/goals?goal=g2'); // an address of an older version
  await expect(heading(page, 'Run 10 km')).toBeVisible();
  await page.goto('/goals/nothing');
  await page.getByRole('link', { name: 'Go to all goals' }).click();
  await expect(heading(page, 'Goals for 2027')).toBeVisible();

  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click(); // made-up steps leave no history
  await addGoal(page, 'Senior Fullstack Developer');
  await page.getByLabel('How progress is counted').selectOption('Roadmap');
  await page.getByText(/^Skills from the roadmaps/).click();
  await page.getByLabel(/^Async/).check();
  await page.getByLabel(/^TypeScript/).check();
  // What these two wait for is not in the goal yet.
  await expect(page.getByText(/^To be learned first and not/)).toContainText(
    'HTML and CSS',
  );
  await button(page, 'Add them').click();
  await expect(page.getByLabel(/^HTML and CSS/)).toBeChecked();
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  await expect(heading(page, 'Senior Fullstack Developer')).toBeVisible();
  const head = page.locator('.goal-head');
  const before = await head.locator('.goal-numbers').textContent();
  const [done = 0, total = 0] = (before?.match(/\d+/g) ?? []).map(Number);
  expect(total).toBeGreaterThan(done);

  const next = region(page, 'Next step');
  const title = (await next.locator('p b').textContent()) ?? '';
  await next.getByText('More dates', { exact: true }).click();
  await next.getByRole('button', { name: 'This week' }).click();
  await expect(next).toContainText('Planned: week of');
  await next.getByText('Move', { exact: true }).click();
  await next.getByRole('button', { name: 'Today' }).click();
  await expect(next).toContainText('Planned: Thu, 24 December');
  await expect(next.getByRole('button', { name: 'Today' })).toHaveCount(0);
  expect(await tasksCalled(page, title)).toBe(1);
  await expect(region(page, 'Tasks this week')).toContainText(title);

  await page.getByRole('link', { name: 'Today' }).click();
  await expect(head).toHaveCount(0);
  await page.getByRole('checkbox', { name: title }).click();
  await page.goBack();
  await expect(head).toContainText(`${done + 1} of ${total} steps`);
  await expect(region(page, 'Recent progress')).toContainText(title);

  await page.goto('/goals');
  const card = region(page, 'Senior Fullstack Developer');
  await button(page, 'Edit: Senior Fullstack Developer').click();
  await button(page, 'Delete').click();
  await expect(card).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(card).toBeVisible();
});

test('numbers are written down, a goal is completed and reopened', async ({
  page,
}) => {
  await addGoal(page, 'Solve problems');
  await page.getByLabel('How progress is counted').selectOption('Number');
  await expect(button(page, 'Add')).toBeDisabled();
  await page.getByLabel('How many').fill('10');
  await page.getByLabel('Of what').fill('problems');
  await button(page, 'Add').click();
  const head = page.locator('.goal-head');
  for (const amount of ['3', '1,5']) {
    await page.getByLabel(/^How many more/).fill(amount);
    await button(page, 'Write down').click();
  }
  await expect(head).toContainText('4.5 of 10 problems');
  await expect(head).toContainText('45%');
  await page.reload();
  await expect(head).toContainText('45%');

  await button(page, 'Complete').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('It is at 45%');
  await dialog.getByLabel('What came out of it').fill('Enough for now');
  await dialog.getByRole('button', { name: 'Complete' }).click();
  await expect(head).toContainText('Completed on 24 December 2026');

  await page.goto('/goals');
  await expect(region(page, 'Solve problems')).toHaveCount(0);
  await page.getByRole('link', { name: 'Completed' }).click();
  const card = region(page, 'Solve problems');
  await expect(card).toContainText('Enough for now');
  await card.getByRole('link', { name: 'Open history' }).click();
  await expect(region(page, 'Recent progress')).toBeFocused();
  await button(page, 'Reopen').click();
  await expect(head).toContainText('4.5 of 10 problems');
});

test('a milestone: preparation, a new date, the calendar', async ({ page }) => {
  await page.goto('/goals/milestones');
  await button(page, 'Add milestone').click();
  await page.getByLabel('What has to be there').fill('A test race');
  await page.getByLabel('Date', { exact: true }).fill('2026-12-29');
  await page.getByRole('dialog').getByLabel(/^Goal/).selectOption('Run 10 km');
  await page.getByLabel('How to tell').fill('5 km without a stop');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  const soon = region(page, 'Due soon');
  await expect(soon).toContainText('29 December 2026, in 5 days');
  await soon.getByText('More dates', { exact: true }).click();
  await soon.getByRole('button', { name: 'This week' }).click();
  await soon.getByText('Move', { exact: true }).click();
  await soon.getByRole('button', { name: 'Today' }).click();
  expect(await tasksCalled(page, 'Prepare: A test race')).toBe(1);

  await button(page, 'Edit: A test race').click();
  await page.getByLabel('Date', { exact: true }).fill('2027-02-10');
  await button(page, 'Save').click();
  const upcoming = region(page, 'Upcoming');
  await expect(upcoming).toContainText('At first 29 December 2026');
  for (const path of ['/planner', '/planner/hours', '/planner/month']) {
    await page.goto(`${path}?day=2027-02-10`);
    await expect(
      page.getByRole('link', { name: 'Milestone: A test race' }),
    ).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.getByRole('link', { name: 'Milestone: A test race' }).click();
  await expect(heading(page, 'Run 10 km')).toBeVisible();
  await page
    .getByRole('checkbox', { name: 'A test race', exact: true })
    .click();
  await expect(region(page, 'Milestones')).toContainText('Completed');
  // Reaching it does not close the steps of the goal.
  await expect(page.locator('.goal-head')).toContainText('0 of 3 steps');
});

test('up to three goals are pinned to Today, in a chosen order', async ({
  page,
}) => {
  for (const id of ['g3', 'g1']) {
    await page.goto(`/goals/${id}`);
    await button(page, 'Pin to Today').click();
    await expect(button(page, 'Unpin from Today')).toBeVisible();
  }
  await page.goto('/');
  const titles = region(page, 'Active goals').locator('a b');
  await expect(titles).toHaveText(['Read 24 books', 'A frontend job']);
  await button(page, 'Customize Today').click();
  await button(page, 'Settings: Active goals').click();
  await button(page, 'Move up: A frontend job').click();
  await saveToday(page);
  await expect(titles).toHaveText(['A frontend job', 'Read 24 books']);

  await page.goto('/goals/g1');
  await button(page, 'Pause').click();
  await page.goto('/');
  await expect(titles).toHaveText(['Read 24 books']);
});

test('the stages of a roadmap with what they depend on', async ({
  page,
  isMobile,
}) => {
  await page.goto('/goals/roadmaps');
  await expect(button(page, isMobile ? 'Stages' : 'Map')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await button(page, 'Stages').click();
  const react = page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: /^React,/ }),
  });
  await expect(react).not.toContainText('After:');
  await button(page, 'Show dependencies').click();
  await expect(react).toContainText('After:');
  await react.getByRole('button', { name: /^React,/ }).click();
  await expect(react.getByRole('heading', { name: 'React' })).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});
