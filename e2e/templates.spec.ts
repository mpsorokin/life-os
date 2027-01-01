import {
  button,
  expect,
  noSideScroll,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Templates of days and weeks, and a day planned from the moment it starts
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const NOW = new Date('2026-12-24T11:30:00+03:00');
const TODAY = '2026-12-24';

const dialog = (page: Page) => page.getByRole('dialog');
const inDialog = (page: Page, name: string | RegExp) =>
  dialog(page).getByRole('button', { name, exact: true });
const line = (page: Page, text: string | RegExp) =>
  dialog(page)
    .locator('.draft-list > li')
    .filter({ has: page.locator('b', { hasText: text }) });
const card = (page: Page, name: string) =>
  page
    .locator('.card.tile')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

interface Stored {
  tasks: { title: string; time: string | null; date: string | null }[];
  events: { title: string; date: string; time: string }[];
}
const plan = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

async function start(page: Page, path = '/') {
  await page.clock.setFixedTime(NOW);
  await page.goto(path);
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
}

async function addCall(page: Page) {
  await button(page, 'Add a task').first().click();
  await inDialog(page, 'Event').click();
  await page.getByLabel('What it is').fill('Client call');
  await page.getByLabel('Starts at').fill('18:00');
  await page.getByLabel('Ends at').fill('18:30');
  await inDialog(page, 'Add').click();
  await expect(dialog(page)).toHaveCount(0);
}

test('starts a day around a call, once', async ({ page }) => {
  await start(page);
  await addCall(page);
  await button(page, 'Start my day').click();
  await expect(page.getByLabel('The day starts at')).toHaveValue('11:30');
  await page.getByLabel('Plan until').fill('23:00');
  await expect(line(page, 'Client call')).toHaveText(
    /18:00–18:30.*in the plan, stays/,
  );
  await expect(line(page, 'Work after lunch')).toHaveCount(2);
  await expect(dialog(page).getByRole('status')).toContainText('6 new');
  expect(await noSideScroll(page)).toBe(true);

  // Leaving the draft changes nothing.
  const before = await storedPlan(page);
  await inDialog(page, 'Cancel').click();
  expect(await storedPlan(page)).toBe(before);

  await button(page, 'Start my day').click();
  await page.getByLabel('Plan until').fill('23:00');
  await inDialog(page, 'Save the plan').click();
  await expect(dialog(page)).toHaveCount(0);
  const after = await plan(page);
  expect(after.tasks).toHaveLength(6);
  expect(after.events).toMatchObject([{ title: 'Client call', time: '18:00' }]);

  // A second start has nothing to add.
  await button(page, 'Start my day').click();
  await expect(dialog(page).getByRole('status')).toContainText(
    'Nothing to change',
  );
  await expect(inDialog(page, 'Save the plan')).toBeDisabled();
  await page.keyboard.press('Escape');

  await button(page, 'Undo').click();
  await expect.poll(async () => (await plan(page)).tasks).toHaveLength(0);
  expect((await plan(page)).events).toHaveLength(1);
});

test('shows what does not fit, and all of it works without dragging', async ({
  page,
}) => {
  await start(page);
  await button(page, 'Start my day').click();
  // No call has been planned, and none is made up.
  await expect(line(page, /call/i)).toHaveCount(0);

  await page.getByLabel('The day starts at').fill('15:00');
  await page.getByLabel('Plan until').fill('22:00');
  const out = dialog(page).getByRole('region', { name: 'Without a place' });
  await expect(out).toContainText('Work after lunch');
  const rest = out.getByRole('group', { name: 'Work after lunch' });
  await rest.getByRole('button', { name: 'To the week' }).click();
  await expect(
    rest.getByRole('button', { name: 'To the week' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await out
    .getByRole('group', { name: 'Personal project' })
    .getByRole('button', { name: 'Skip' })
    .click();
  await expect(page.getByLabel('Personal project')).not.toBeChecked();

  // Another hour and length
  await button(page, /^Change: Breakfast/).click();
  await line(page, 'Breakfast').getByLabel('Starts at').fill('15:00');
  await expect(line(page, 'Breakfast')).toContainText('15:00–15:30');
  await line(page, 'Breakfast').getByLabel('Minutes').fill('15');
  await expect(line(page, 'Breakfast')).toContainText('15:00–15:15');
  await expect(line(page, 'Breakfast')).toContainText('placed by you');

  await inDialog(page, 'Save the plan').click();
  await expect(dialog(page)).toHaveCount(0);
  const { tasks } = await plan(page);
  expect(tasks.find(({ title }) => title === 'Breakfast')).toMatchObject({
    time: '15:00',
    date: TODAY,
  });
  expect(
    tasks.filter(({ title, date }) => title === 'Work after lunch' && !date),
  ).toHaveLength(1);
  expect(tasks.some(({ title }) => title === 'Personal project')).toBe(false);
});

test('moves a part of the draft with the mouse and with arrows', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The hours are folded on a phone');
  await start(page);
  await button(page, 'Start my day').click();
  await page.getByLabel('Plan until').fill('23:45');
  const block = button(page, /^Move Breakfast/);
  await block.focus();
  await page.keyboard.press('ArrowDown');
  await expect(line(page, 'Breakfast')).toContainText('12:15–12:45');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(line(page, 'Breakfast')).toContainText('12:15–13:00');

  const box = await block.boundingBox();
  if (!box) throw new Error('Breakfast is not on the hours');
  await page.mouse.move(box.x + 60, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 50, { steps: 4 });
  await page.mouse.move(box.x + 60, box.y + 134, { steps: 4 });
  await page.mouse.up();
  await expect(line(page, 'Breakfast')).not.toContainText('12:15');
  await expect(line(page, 'Breakfast')).toContainText('placed by you');
  // Until it is saved, the plan is empty.
  expect((await plan(page)).tasks).toHaveLength(0);
});

test('keeps a library of days', async ({ page }) => {
  await start(page, '/planner/templates');
  await expect(card(page, 'Regular workday')).toContainText('5 items, 10 h');
  expect(await noSideScroll(page)).toBe(true);

  await button(page, 'New day').click();
  await page.getByLabel('Name', { exact: true }).fill('Day of exams');
  await inDialog(page, 'Add an item').click();
  await page.getByLabel('What it is').fill('Exam');
  await inDialog(page, 'At an hour').click();
  await page.getByLabel('Hour', { exact: true }).fill('10:00');
  await inDialog(page, 'Add an item').click();
  await page.getByLabel('What it is').fill('Way there');
  await inDialog(page, 'At an hour').click();
  await page.getByLabel('Hour', { exact: true }).fill('10:30');
  await expect(dialog(page)).toContainText('Overlaps with “Exam” by 30 min.');
  await page.getByLabel('Hour', { exact: true }).fill('09:00');
  await expect(dialog(page)).not.toContainText('Overlaps');
  await expect(
    dialog(page).getByRole('region', { name: 'Example' }),
  ).toContainText('10:00–11:00');
  await inDialog(page, 'Add').click();
  await expect(card(page, 'Day of exams')).toContainText('2 items, 2 h');

  await button(page, 'Duplicate: Day of exams').click();
  await expect(card(page, 'Day of exams (copy)')).toBeVisible();
  await button(page, 'Archive: Day of exams (copy)').click();
  await expect(card(page, 'Day of exams (copy)')).toBeHidden();
  await page.getByText('Archive, 1 template').click();
  await button(page, 'Delete: Day of exams (copy)').click();
  await expect(card(page, 'Day of exams (copy)')).toHaveCount(0);
});

test('saves a planned day and plans a week', async ({ page }) => {
  await start(page);
  await addCall(page);
  await page.goto('/planner/templates');
  await button(page, 'Save a planned day').click();
  await inDialog(page, 'As on the clock').click();
  await page.getByLabel('Name', { exact: true }).fill('Day of a call');
  await inDialog(page, 'Save the template').click();
  await expect(card(page, 'Day of a call')).toContainText('18:00, 30 min');

  await button(page, 'New week').click();
  await page.getByLabel('Name', { exact: true }).fill('Work week');
  await dialog(page)
    .getByRole('combobox', { name: 'Mon' })
    .selectOption({ label: 'Regular workday' });
  await inDialog(page, 'Monday’s for all working days').click();
  await expect(dialog(page).getByRole('combobox', { name: 'Sat' })).toHaveValue(
    '',
  );
  await inDialog(page, 'Add a result').click();
  await dialog(page)
    .getByRole('textbox', { name: 'Result 1' })
    .fill('Finish the report');
  await inDialog(page, 'Add').click();

  await button(page, 'Use: Work week').click();
  await expect(dialog(page)).toContainText('Friday, 25 December');
  await expect(dialog(page)).not.toContainText('Saturday');
  await dialog(page)
    .getByRole('checkbox', { name: /Thursday, 24 December/ })
    .uncheck();
  await inDialog(page, 'Plan the week').click();
  await expect(dialog(page)).toHaveCount(0);
  const { tasks } = await plan(page);
  expect(tasks.some(({ title }) => title === 'Finish the report')).toBe(true);
  expect(
    tasks.every(({ date }) => date === null || date === '2026-12-25'),
  ).toBe(true);
});
