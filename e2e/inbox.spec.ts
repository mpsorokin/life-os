import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  region,
  test,
  type Page,
} from './fixtures.ts';

// The inbox, the top three of the week, countdowns and notes
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

interface Stored {
  tasks: { id: string; title: string }[];
  countdowns: { id: string }[];
}
const plan = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('planner:data') ?? '{}') as Stored,
  );
const box = (page: Page, name: string) =>
  page.getByRole('checkbox', { name, exact: true });
const quick = (page: Page) => page.getByLabel('Quick add a task');
const add = async (page: Page, text: string) => {
  await quick(page).fill(text);
  await page.keyboard.press('Enter');
  await expect(quick(page)).toHaveValue('');
};
async function addCard(page: Page, name: string) {
  await page.goto('/?customize');
  await button(page, `Add: ${name}`).click();
  await button(page, 'Save').click();
  // The focus comes back here, and would leave a field that is being filled.
  await expect(button(page, 'Customize Today')).toBeFocused();
}

test('a task without a date is on three screens and leaves them together', async ({
  page,
}) => {
  await addCard(page, 'Inbox');
  await button(page, 'Start fresh').click();
  await page.keyboard.press('Control+K');
  await expect(quick(page)).toBeFocused();
  await quick(page).fill('Send report by fri 18:00');
  await expect(page.getByText('Goes to: Inbox')).toBeVisible();
  await expect(page.getByText('Deadline by 25 December, 18:00')).toBeVisible();
  await page.keyboard.press('Enter');
  expect((await plan(page)).tasks).toHaveLength(1);

  const inbox = region(page, 'Inbox');
  await expect(inbox.getByText('Send report')).toBeVisible();
  await page.goto('/planner');
  await expect(inbox.getByText('Send report')).toBeVisible();
  await page.goto('/planner/inbox');
  await expect(inbox.getByText('Added 24 December')).toBeVisible();

  await button(page, 'This week: Send report').click();
  await expect(inbox.getByText('Send report')).toHaveCount(0);
  await expect(heading(page, 'Inbox')).toBeFocused();
  await button(page, 'Undo').click();
  await expect(inbox.getByText('by 25 December, 18:00')).toBeVisible();
  await button(page, 'This week: Send report').click();
  await page.goto('/planner');
  await expect(inbox.getByText('Send report')).toHaveCount(0);
  await expect(
    region(page, 'For the week').getByText('by 25 December, 18:00'),
  ).toBeVisible();
  expect((await plan(page)).tasks).toHaveLength(1);
});

test('the inbox is sorted out one by one', async ({ page }) => {
  await page.goto('/planner/inbox');
  const inbox = region(page, 'Inbox');
  const someday = region(page, 'Someday');
  const counter = page.getByRole('link', { name: /^Inbox/ });
  await expect(counter).toHaveAccessibleName('Inbox, 4 open tasks');
  expect(await noSideScroll(page)).toBe(true);

  // The focus goes on to the next task.
  await button(page, 'Someday: Update my CV').click();
  await expect(someday.getByText('Update my CV')).toBeVisible();
  await expect(counter).toHaveAccessibleName('Inbox, 3 open tasks');
  await expect(page.locator('[data-sort]:focus')).toHaveCount(1);
  await button(page, 'Back to the inbox: Update my CV').click();
  await expect(inbox.getByText('Update my CV')).toBeVisible();

  // Schedule changes nothing until Save.
  await button(page, 'Schedule: Update my CV').click();
  await expect(page.getByLabel('Day', { exact: true })).toHaveValue(
    '2026-12-24',
  );
  await page.keyboard.press('Escape');
  await expect(counter).toHaveAccessibleName('Inbox, 4 open tasks');
  await button(page, 'Schedule: Update my CV').click();
  await page.getByLabel('Day', { exact: true }).fill('2026-12-26');
  await button(page, 'Save').click();
  await expect(counter).toHaveAccessibleName('Inbox, 3 open tasks');

  await box(page, 'Book a dentist appointment').click();
  await expect(inbox.getByText('Book a dentist')).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(box(page, 'Book a dentist appointment')).not.toBeChecked();
});

test('the inbox: order, filters and moving several', async ({ page }) => {
  await page.goto('/planner/inbox');
  const inbox = region(page, 'Inbox');
  const titles = inbox.locator('.task-title b');
  await expect(titles.first()).toHaveText('Table booking form');
  await page.getByLabel('Sort by').selectOption('age');
  await expect(titles.first()).toHaveText('Update my CV');
  await button(page, 'No project').click();
  await expect(titles).toHaveCount(2);
  await expect(inbox).toContainText('2 of 4 tasks');
  await button(page, 'Not estimated').click();
  await expect(titles).toHaveText(['Book a dentist appointment']);
  await button(page, 'No project').click();
  await button(page, 'Not estimated').click();

  await button(page, 'Choose several').click();
  await page.getByLabel('Table booking form').check();
  await page.getByLabel('Update my CV').check();
  await button(page, 'Move 2 tasks').click();
  const dialog = page.getByRole('dialog', { name: 'Move 2 tasks' });
  // One for the whole week and nine on its days
  await expect(dialog).toContainText('Already there: 10 open tasks');
  await dialog.getByRole('button', { name: 'A day' }).click();
  await dialog.getByLabel('Day', { exact: true }).fill('2026-12-28');
  await expect(dialog).toContainText('that is earlier');
  expect(await noSideScroll(page)).toBe(true);
  await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(titles).toHaveCount(2);
  await button(page, 'Undo').click();
  await expect(titles).toHaveCount(4);
});

test('the top three: a half done on Work is seen on Today', async ({
  page,
}) => {
  await addCard(page, 'Top three');
  const top = region(page, 'Top three');
  await expect(top).toContainText('This week: 0 of 2, 0%');
  await page.goto('/work');
  const card = page
    .locator('[data-card=k3]')
    .getByRole('button', { name: /^Prepare interview questions/ });
  await card.focus();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName(/, In progress$/);
  await expect(card).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName(/, Done$/);
  await page.goto('/');
  await expect(top).toContainText('This week: 1 of 2, 50%');
  await expect(
    top.getByRole('checkbox', { name: 'Prepare interview questions' }),
  ).toBeChecked();
});

test('the top three: a step, a fourth one and moving away', async ({
  page,
}) => {
  await page.goto('/planner');
  const top = region(page, 'Top three');
  const count = async () => (await plan(page)).tasks.length;

  // A step becomes one task of the week.
  await button(page, 'Choose a result').click();
  await page.getByLabel('Find a task or a step').fill('three times');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /^Run three times/ }).click();
  await expect(top).toContainText('0 of 3');
  const tasks = await count();
  await expect(
    region(page, 'For the week').getByText('Run three times a week'),
  ).toBeVisible();

  await button(page, 'Replace a result').click();
  expect(await noSideScroll(page)).toBe(true);
  await dialog.getByRole('button', { name: /^Update my CV/ }).click();
  await expect(
    page.getByRole('dialog', { name: 'Three are chosen already' }),
  ).toBeVisible();
  await button(page, 'Replace: Run three times a week').click();
  await expect(top.getByRole('listitem')).toHaveCount(3);
  await expect(top.getByText('Run three times a week')).toHaveCount(0);
  expect(await count()).toBe(tasks);

  await button(page, 'Remove from the top three: Update my CV').click();
  await expect(top).toContainText('0 of 2');
  await expect(
    region(page, 'For the week').getByText('Update my CV'),
  ).toBeVisible();

  // Moved to the next week, it asks what to do with its place.
  await top.getByText('Prepare interview questions').click();
  await page.getByLabel('Which week').selectOption('2026-12-28');
  await button(page, 'Save').click();
  await expect(top).toContainText('Moved to: week of 28 December');
  await button(
    page,
    'Pin in its new week: Prepare interview questions',
  ).click();
  await expect(top).toContainText('0 of 1');
  await page.goto('/planner?day=2026-12-30');
  await expect(top.getByText('Prepare interview questions')).toBeVisible();

  await page.goto('/planner?day=2026-12-16');
  await expect(top).toContainText('Nothing was chosen for this week.');
  await expect(button(page, 'Choose a result')).toHaveCount(0);
});

test('the interview date of an older version becomes one event', async ({
  page,
}) => {
  await page.goto('/');
  await add(page, 'Buy milk today');
  await page.evaluate(() => {
    const data = JSON.parse(
      localStorage.getItem('planner:data') ?? '{}',
    ) as Record<string, unknown>;
    delete data.countdowns;
    delete data.priorities;
    delete data.notes;
    localStorage.setItem(
      'planner:data',
      JSON.stringify({
        ...data,
        example: false,
        goals: [], // their milestones are events too
        interview: '2026-12-26',
      }),
    );
  });
  const note = region(page, 'Countdown');
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await expect(note).toContainText('Technical interview in 2 days');
    await expect(note.getByRole('list')).toHaveCount(0); // no other events
  }
  await add(page, 'Buy bread today');
  await page.reload();
  expect((await plan(page)).countdowns).toHaveLength(1);
});

test('countdowns: a pace, a pin and what has passed', async ({ page }) => {
  await page.goto('/');
  const note = region(page, 'Countdown');
  await expect(note).toContainText('Technical interview in 21 days');
  await expect(note).toContainText(/\d+ steps left: about \d+ a day/);
  await expect(note).toContainText('from today to 13 January');

  await button(page, 'Add an event').click();
  await page.getByLabel('What it is').fill('Trip to Rome');
  await page.getByLabel('Date', { exact: true }).fill('2027-03-01');
  await page.getByLabel(/^Pin to Today/).check();
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  await expect(note).toContainText('Trip to Rome in 67 days');
  await expect(note).not.toContainText('a day');
  await expect(note.getByRole('list', { name: 'Other events' })).toContainText(
    'Technical interview',
  );

  await button(page, 'Change: Trip to Rome').click();
  await page.getByLabel('Date', { exact: true }).fill('2026-12-24');
  await button(page, 'Save').click();
  await expect(note).toContainText('Today: Trip to Rome');

  await page.clock.setFixedTime(new Date('2026-12-26T09:00:00+03:00'));
  await page.reload();
  await expect(note).toContainText('Trip to Rome was 2 days ago');
  await button(page, 'Complete').click();
  await expect(note).toContainText('Technical interview in 19 days');

  await page.goto('/planner/year?day=2027-01-14');
  await expect(
    page.getByRole('link', { name: '14 January, Technical interview' }),
  ).toBeVisible();
});

test('without events the countdown waits in the editor', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Change: Technical interview').click();
  await button(page, 'Delete').click();
  // The milestone of a goal is left. Without goals there is nothing to count to.
  const note = region(page, 'Countdown');
  await expect(note).toContainText('A mock interview in 40 days');
  await note.getByRole('link', { name: 'Open the milestone' }).click();
  await button(page, 'Pause').click();
  await page.goto('/');
  await expect(note).toHaveCount(0);
  await button(page, 'Customize Today').click();
  await button(page, 'Settings: Countdown').click();
  await button(page, 'Add an event').click();
  await page.getByLabel('What it is').fill('Exam');
  await button(page, 'Add').click();
  await button(page, 'Cancel').click();
  await expect(region(page, 'Countdown')).toContainText('Exam in 7 days');
});

test('a note is stored in time and outlives its card', async ({ page }) => {
  await addCard(page, 'Quick notes');
  const note = page.getByRole('textbox', { name: /^Note for/ });
  await note.fill('Call the bank tomorrow at 11');
  // Another day at once, without a pause
  await button(page, 'Friday, 25 December').click();
  await expect(note).toHaveValue('');
  await note.fill('A quiet day');
  await page.reload();
  await expect(note).toHaveValue('A quiet day');
  await page.goto('/');
  await expect(note).toHaveValue('Call the bank tomorrow at 11');

  // A piece of it becomes a task. Escape makes none and leads back.
  await expect(button(page, /^Select some text/)).toBeDisabled();
  await note.press('Control+A');
  await button(page, 'Make a task from the selection').click();
  await expect(quick(page)).toBeFocused();
  await expect(
    page.getByText('Goes to: Fri, 25 December, 11:00'),
  ).toBeVisible();
  const before = (await plan(page)).tasks.length;
  await page.keyboard.press('Escape');
  await expect(quick(page)).toHaveValue('');
  await expect(note).toBeFocused();
  expect((await plan(page)).tasks).toHaveLength(before);
  await note.press('Control+A');
  await button(page, 'Make a task from the selection').click();
  await page.keyboard.press('Enter');
  await expect(quick(page)).toHaveValue('');
  expect((await plan(page)).tasks).toHaveLength(before + 1);
  await expect(note).toHaveValue('Call the bank tomorrow at 11');

  await button(page, 'Customize Today').click();
  await button(page, 'Hide: Quick notes').click();
  await button(page, 'Save').click();
  await expect(note).toHaveCount(0);
  await addCard(page, 'Quick notes');
  await expect(note).toHaveValue('Call the bank tomorrow at 11');
});

test('a note that does not fit says so', async ({ page }) => {
  await addCard(page, 'Quick notes');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('quota');
    };
  });
  await page.getByRole('textbox', { name: /^Note for/ }).fill('Lost?');
  await expect(region(page, 'Quick notes')).toContainText('only in this tab');
});

test('a countdown opens its own roadmap, not the first one', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Change: Technical interview').click();
  const link = page.getByLabel('What to be ready with');
  await link.selectOption({ label: 'Algorithms' });
  await button(page, 'Save').click();
  await page.getByRole('link', { name: 'Open Algorithms' }).click();
  const tab = (name: string) => button(page, name);
  await expect(tab('Algorithms')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(tab('Algorithms')).toHaveAttribute('aria-pressed', 'true');

  // Another one stays after a reload too, and one step back is Today.
  await tab('Frontend').focus(); // Safari does not focus a clicked button
  await page.keyboard.press('Enter');
  await expect(tab('Frontend')).toHaveAttribute('aria-pressed', 'true');
  await expect(tab('Frontend')).toBeFocused();
  await page.reload();
  await expect(tab('Frontend')).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(page.locator('.hero')).toBeVisible();
});
