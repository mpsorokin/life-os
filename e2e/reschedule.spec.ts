import {
  button,
  expect,
  noSideScroll,
  NOW,
  openSettings,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Moving a task to another time, and reminders while the planner is open
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const dialog = (page: Page) => page.getByRole('dialog');
const save = async (page: Page) => {
  await dialog(page)
    .getByRole('button', { name: /^(Save|Add)$/ })
    .click();
  await expect(dialog(page)).toHaveCount(0);
};
const option = (page: Page, name: string) =>
  dialog(page).getByRole('listitem').filter({ hasText: name });
const reminders = (page: Page) => region(page, 'Reminders');

async function start(page: Page, now = NOW, path = '/') {
  await page.clock.setFixedTime(now);
  await page.goto(path);
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
}

// The clock of the app looks again when the page comes back into view.
async function passTo(page: Page, moment: string) {
  await page.clock.setFixedTime(new Date(moment));
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
}

// `due`: today at this time. `every`: the value of the field
async function addTask(
  page: Page,
  title: string,
  extra: { minutes?: number; time?: string; due?: string; every?: string } = {},
) {
  await button(page, 'Add a task').first().click();
  await page.getByLabel('What to do').fill(title);
  if (extra.time) await page.getByLabel(/^Time/).fill(extra.time);
  if (extra.minutes)
    await page
      .getByLabel('How long it takes')
      .selectOption(String(extra.minutes));
  if (extra.every) await page.getByLabel('Repeat').selectOption(extra.every);
  if (extra.due) {
    await page.getByLabel('Deadline, if any').fill('2026-12-24');
    await page.getByLabel('By what time').fill(extra.due);
  }
  await save(page);
}

async function addEvent(page: Page, title: string, from: string, to: string) {
  await button(page, 'Add a task').first().click();
  await button(page, 'Event').click();
  await page.getByLabel('What it is').fill(title);
  await page.getByLabel('Starts at').fill(from);
  await page.getByLabel('Ends at').fill(to);
  await save(page);
}

test('a task moves to a window that holds it, and undo brings it back', async ({
  page,
}) => {
  await start(page, new Date('2026-12-24T17:20:00+03:00'));
  await addEvent(page, 'Meeting', '18:00', '19:00');
  await addTask(page, 'Essay', { minutes: 45, time: '12:00' });
  await button(page, 'Move to another time: Essay').click();
  // 45 minutes do not fit before the meeting.
  await expect(option(page, 'Later today')).toContainText('19:00–19:45');
  await expect(option(page, 'Tomorrow morning')).toContainText(
    'Fri, 25 December, 08:00–08:45',
  );
  await expect(dialog(page)).not.toContainText('17:30');
  await page.getByLabel('How long it takes').selectOption('30');
  await expect(option(page, 'Later today')).toContainText('17:30–18:00');
  await page.getByLabel('How long it takes').selectOption('240');
  await expect(option(page, 'Later today')).toContainText(
    'No free window of 4 h is left today',
  );
  await page.getByLabel('How long it takes').selectOption('45');
  expect(await noSideScroll(page)).toBe(true);

  await option(page, 'Tomorrow evening').getByRole('button').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('status').last()).toContainText(
    'Essay: Fri, 25 December, 18:00–18:45',
  );
  expect(await storedPlan(page)).toContain('"date":"2026-12-25"');
  await button(page, 'Undo').click();
  await expect(button(page, 'Move to another time: Essay')).toBeVisible();

  await page.clock.setFixedTime(NOW);
  await page.reload();
  await button(page, 'Move to another time: Essay').click();
  await expect(option(page, 'Later today')).toContainText('14:15–15:00');
  // The minute passes while the dialog is open, and the page has not noticed it.
  await page.clock.setFixedTime(new Date('2026-12-24T14:20:00+03:00'));
  await option(page, 'Later today').getByRole('button').click();
  await expect(dialog(page).getByRole('alert')).toContainText(
    'nothing was changed',
  );
});

test('a day by hand, with or without an hour', async ({ page }) => {
  await start(page);
  await addTask(page, 'Essay', { minutes: 60 });
  await button(page, 'Move to another time: Essay').click();
  const other = dialog(page).getByRole('region', { name: 'Another day' });
  await other.getByLabel('Another day').fill('2026-12-30');
  await expect(other.getByRole('button').first()).toContainText('08:00–09:00');
  await other.getByRole('button', { name: /no hour/ }).click();
  await expect(page.getByRole('status').last()).toContainText(
    'Essay: Wed, 30 December',
  );
});

test('no room before the deadline is said, and the deadline stays', async ({
  page,
}) => {
  await start(page);
  await addEvent(page, 'Meeting', '14:00', '17:30');
  await addTask(page, 'Report', { minutes: 45, due: '18:00' });
  await button(page, 'Move to another time: Report').first().click();
  const next = dialog(page).getByRole('region', { name: 'Next available' });
  await expect(next.getByRole('status')).toContainText(
    'No free window of 45 min is left before the deadline, by 24 December, 18:00.',
  );
  await expect(option(page, 'Later today')).toContainText('after the deadline');
  // A shorter one fits. The window is in the list above, not again below.
  await page.getByLabel('How long it takes').selectOption('30');
  await expect(option(page, 'Later today')).toContainText('17:30–18:00');
  await expect(option(page, 'Later today')).not.toContainText(
    'after the deadline',
  );
  await expect(next.getByRole('button', { name: /17:30–18:00/ })).toHaveCount(
    0,
  );
  await page.getByLabel('How long it takes').selectOption('45');
  await option(page, 'Later today').getByRole('button').click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await storedPlan(page)).toContain(
    '"due":{"date":"2026-12-24","time":"18:00"}',
  );
});

test('the inbox passes the focus on after a move', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/planner/inbox');
  await button(page, 'Find time: Table booking form').click();
  await expect(dialog(page)).toContainText('by 27 December, 18:00');
  // Next week is after the deadline: possible, but said.
  await expect(option(page, 'Next week')).toContainText('after the deadline');
  await option(page, 'Next week').getByRole('button').click();
  await expect(button(page, 'Find time: Table booking form')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /^Today: / }).first(),
  ).toBeFocused();
});

test('the planner opens the same menu from the form', async ({ page }) => {
  await start(page);
  await addTask(page, 'Essay', { minutes: 60 });
  await storedPlan(page);
  await page.goto('/planner');
  await page.getByRole('button', { name: /^Essay/ }).click();
  await button(page, 'Find another time').click();
  await option(page, 'Someday').getByRole('button').click();
  await expect(page.getByRole('status').last()).toContainText('Essay: Someday');
});

test('one repeat moves alone, the series after a look at its days', async ({
  page,
}) => {
  await start(page);
  await addTask(page, 'Run', { time: '10:00', every: 'week' });
  await button(page, 'Move to another time: Run').click();
  await expect(button(page, 'Only this one')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await button(page, 'This and later').click();
  await expect(option(page, 'Someday')).toHaveCount(0);
  await option(page, 'Tomorrow morning').getByRole('button').click();
  const change = dialog(page).getByRole('region', { name: 'What will change' });
  await expect(change).toContainText('Thu 24 Dec, Thu 31 Dec');
  await expect(change).toContainText('Fri 25 Dec, Fri 1 Jan');
  await button(page, 'Move the series').click();
  await expect(page.getByRole('status').last()).toContainText(
    'this and later, from Fri, 25 December, 08:00–09:00',
  );
});

/* Reminders */

async function turnOn(page: Page) {
  await openSettings(page, 'Notifications');
  await page.getByLabel('Remind me of the plan').check();
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);
}

test('an event is reminded of once, on the page', async ({ page }) => {
  await start(page);
  await addEvent(page, 'Dentist', '16:00', '17:00');
  await turnOn(page);
  await expect(reminders(page)).toHaveCount(0);
  await passTo(page, '2026-12-24T15:45:00+03:00');
  await expect(reminders(page)).toContainText('16:00–17:00, in 15 min');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Open: Dentist').click();
  await expect(page.getByLabel('What it is')).toHaveValue('Dentist');
  await page.keyboard.press('Escape');
  await expect(reminders(page)).toHaveCount(0);
  await storedPlan(page);
  await page.reload();
  await expect(page.getByLabel('Quick add a task')).toBeVisible();
  await passTo(page, '2026-12-24T15:46:00+03:00');
  await expect(reminders(page)).toHaveCount(0);
});

test('a habit reminds at its time until it is done', async ({ page }) => {
  await start(page, NOW, '/lifestyle/habits');
  await turnOn(page);
  await button(page, 'New habit').click();
  await page.getByLabel('Name').fill('Stretching');
  await page.getByLabel('Remind at, if not done yet').fill('15:00');
  await dialog(page).getByRole('button', { name: 'Add' }).click();
  await passTo(page, '2026-12-24T15:00:00+03:00');
  await expect(reminders(page)).toContainText('Stretching');
  await button(page, 'Dismiss: Stretching').click();
  await expect(reminders(page)).toHaveCount(0);
});

test('quiet hours need two different ends', async ({ page }) => {
  await start(page);
  await openSettings(page, 'Notifications');
  await expect(page.getByLabel('Quiet hours')).toHaveCount(0);
  await page.getByLabel('Remind me of the plan').check();
  await page.getByLabel('Quiet to').fill('23:00');
  await expect(dialog(page).getByRole('alert')).toContainText('differ');
  await expect(button(page, 'Save')).toBeDisabled();
  await page.getByLabel('Quiet to').fill('07:00');
  await button(page, 'Save').click();
  await openSettings(page, 'Notifications');
  await expect(page.getByLabel('Quiet to')).toHaveValue('07:00');
});

test('an address opens the entry once', async ({ page }) => {
  await start(page);
  await addTask(page, 'Essay');
  const id =
    /"id":"([^"]+)","title":"Essay"|"title":"Essay"[^}]*?"id":"([^"]+)"/.exec(
      (await storedPlan(page)) ?? '',
    );
  await page.goto(`/?open=task%3A${id?.[1] ?? id?.[2] ?? ''}`);
  await expect(page.getByLabel('What to do')).toHaveValue('Essay');
  await expect(page).toHaveURL('/');
});
