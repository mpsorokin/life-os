import {
  button,
  expect,
  noSideScroll,
  NOW,
  putPlan,
  region,
  rows,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// On every page: add an entry, edit it and check it after a reload.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

test('quick entry and the task dialog', async ({ page }) => {
  await page.goto('/planner');
  await page.getByLabel('Quick add a task').fill('call sat at 11');
  await expect(
    page.getByText('Goes to: Sat, 26 December, 11:00'),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  const saturday = region(page, 'Saturday, 26 December');
  await saturday.getByText('Call').click();

  const dialog = page.getByRole('dialog', { name: 'Task' });
  await dialog.getByLabel('What to do').fill('Call with the team');
  await dialog.getByLabel('Day', { exact: true }).fill('2026-12-27');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  const sunday = region(page, 'Sunday, 27 December');
  await expect(sunday.getByText('Call with the team')).toBeVisible();

  await sunday.getByText('Call with the team').click();
  await button(page, 'Delete').click();
  await expect(sunday.getByText('Call with the team')).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(sunday.getByText('Call with the team')).toBeVisible();
});

test('a task on a weekday and dragging to the inbox', async ({
  page,
  isMobile,
}) => {
  await page.goto('/planner');
  const friday = region(page, 'Friday, 25 December');
  await friday.getByRole('button', { name: 'Add' }).click();
  await page.getByLabel('What to do').fill('Buy tickets');
  await page.keyboard.press('Enter');
  const task = friday.getByRole('listitem').filter({ hasText: 'Buy tickets' });
  await expect(task).toBeVisible();
  if (isMobile) return; // e2e/drag.spec.ts drags with a finger
  const inbox = region(page, 'Inbox');
  await task.dragTo(inbox);
  await expect(inbox.getByText('Buy tickets')).toBeVisible();
});

test('a new habit', async ({ page }) => {
  await page.goto('/lifestyle/habits');
  await button(page, 'New habit').click();
  await page.getByLabel('Name', { exact: true }).fill('Stretching');
  await page.getByLabel('Times a day').fill('2');
  await page.getByLabel('Of what').fill('times');
  await page.keyboard.press('Enter');
  const cell = page.getByRole('button', { name: /^Stretching, 24 December/ });
  await cell.click();
  await expect(cell).toHaveAccessibleName('Stretching, 24 December: 1 of 2');
  await cell.click();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Edit: Stretching').click();
  await button(page, 'Delete').click();
  await expect(cell).toHaveCount(0);
});

test('a workout and the weight', async ({ page }) => {
  await page.goto('/gym');
  await button(page, 'Start a workout').click();
  await page.getByLabel('Pull-ups, set 1').fill('10');
  await page.getByLabel('New exercise').fill('Plank');
  await page.keyboard.press('Enter');
  await page.getByLabel('Plank, set 1').fill('60');
  await page.reload();
  await expect(page.getByLabel('Pull-ups, set 1')).toHaveValue('10');
  await button(page, 'Finish the workout').click();
  await expect(page.getByRole('status')).toContainText(
    'Workout recorded. Ready to start: Weighted pull-ups',
  );
  await expect(
    page.getByRole('heading', { name: 'Workout, Thu, 24 December' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Lifestyle' }).click();
  await page.getByRole('link', { name: 'Weight' }).click();
  const weight = page.getByLabel('Weight, kg');
  await weight.fill('79,4');
  await weight.press('Enter');
  await expect(button(page, 'Update')).toBeVisible();
  await page.reload();
  await expect(weight).toHaveValue('79.4');
});

const workout = (id: string, date: string, extra: object = {}) => ({
  id: `own-${id}`,
  date,
  name: id,
  done: true,
  items: [{ exercise: 'Dips', sets: [8, 7] }],
  ...extra,
});

async function seedWorkouts(page: Page, workouts: object[]) {
  await page.goto('/gym');
  await button(page, 'Start a workout').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  await putPlan(page, JSON.stringify({ ...plan, workouts }));
  await page.goto('/gym');
}
const storedWorkouts = async (page: Page) =>
  (
    JSON.parse((await storedPlan(page)) ?? '{}') as {
      workouts: { id: string; name: string; done: boolean; items: unknown[] }[];
    }
  ).workouts;

test('a workout is resumed after a reload and finished once', async ({
  page,
}) => {
  await seedWorkouts(page, []);
  await button(page, 'Start a workout').click();
  await expect(region(page, 'New workout')).toBeFocused();
  await page.getByLabel('New exercise').fill('Pull-ups');
  await page.keyboard.press('Enter');
  await page.getByLabel('Pull-ups, set 1').fill('5');
  await page.getByLabel('Name of the workout').fill('Back');
  await page.goto('/');
  await page.goto('/gym');
  await expect(page.getByLabel('Pull-ups, set 1')).toHaveValue('5');
  await button(page, 'Finish the workout').click();
  await expect(
    page.getByRole('heading', { name: 'Back, Thu, 24 December' }),
  ).toBeVisible();
  await expect(region(page, 'Workout')).toBeFocused();
  const rows = region(page, 'Past workouts').getByRole('listitem');
  await expect(rows).toHaveText(['BackThu, 24 December. 1 exercise, 1 set']);

  await button(page, 'New workout').click();
  await expect(page.getByLabel('Pull-ups, set 1')).toHaveValue('');
  await expect(rows).toHaveCount(1);
});

test('a past workout is corrected beside an unfinished one', async ({
  page,
  browserName,
}) => {
  await seedWorkouts(page, [
    workout('Draft', '2026-12-22', { done: false }),
    workout('Today', '2026-12-24'),
    workout('Old', '2026-12-10', { minutes: 40 }),
  ]);
  // The finished one of today does not hide the unfinished one
  await expect(page.getByLabel('Name of the workout')).toHaveValue('Draft');
  await page.getByRole('link', { name: /^Old/ }).click();
  await expect(region(page, 'Workout')).toContainText('Old, Thu, 10 December');
  await expect(button(page, 'New workout')).toHaveCount(0);

  const before = await storedPlan(page);
  const history = (await rows(page, 'history')).length;
  const dialog = page.getByRole('dialog');
  await button(page, 'Edit').click();
  await dialog.getByLabel('Name', { exact: true }).fill('Wrong');
  await dialog.getByLabel('Dips, set 1').fill('99');
  await button(page, 'Cancel').click();
  await expect(dialog).toHaveCount(0);
  // Safari does not focus a pressed button, so there is nothing to return to.
  if (browserName !== 'webkit')
    await expect(button(page, 'Edit')).toBeFocused();
  await button(page, 'Edit').click();
  await dialog.getByLabel('Name', { exact: true }).fill('Wrong');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await storedPlan(page)).toBe(before);

  await button(page, 'Edit').click();
  await expect(dialog.getByLabel('Name', { exact: true })).toHaveValue('Old');
  await dialog.getByLabel('Name', { exact: true }).fill('Arms');
  await dialog.getByLabel('Dips, set 2').fill('9');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Save').click();
  await expect(region(page, 'Workout')).toContainText('Arms, Thu, 10 December');
  await expect(region(page, 'Workout')).toContainText('8 / 9');
  await expect
    .poll(async () => (await storedWorkouts(page)).map((w) => w.name))
    .toEqual(['Draft', 'Today', 'Arms']);
  expect(await rows(page, 'history')).toHaveLength(history);

  await page.getByRole('link', { name: /^Resume: Draft/ }).click();
  await expect(region(page, 'New workout')).toBeFocused();
});

test('every unfinished workout can be resumed or deleted', async ({ page }) => {
  await seedWorkouts(page, [
    workout('First', '2026-12-20', { done: false }),
    workout('Second', '2026-12-22', { done: false }),
  ]);
  await expect(page.getByLabel('Name of the workout')).toHaveValue('Second');
  const drafts = region(page, 'Unfinished workouts');
  await button(page, 'Delete: First, Sun, 20 December').click();
  await expect(drafts).toHaveCount(0);
  await expect(region(page, 'New workout')).toBeFocused();
  await button(page, 'Undo').click();
  await drafts.getByRole('link', { name: /^Resume: First/ }).click();
  await expect(page.getByLabel('Name of the workout')).toHaveValue('First');

  await button(page, 'Delete').click();
  await expect(page.getByLabel('Name of the workout')).toHaveValue('Second');
  await expect(region(page, 'Workout not found')).toHaveCount(0);
  await expect(region(page, 'Past workouts')).toBeFocused();
  await expect
    .poll(async () => (await storedWorkouts(page)).map((w) => w.name))
    .toEqual(['Second']);
});

test('a correction does not write over another tab', async ({
  page,
  context,
}) => {
  await seedWorkouts(page, [workout('Legs', '2026-12-10')]);
  const editName = async (tab: Page, name: string) => {
    await tab.getByRole('link', { name: /^Legs/ }).click();
    await button(tab, 'Edit').click();
    await tab
      .getByRole('dialog')
      .getByLabel('Name', { exact: true })
      .fill(name);
  };
  await editName(page, 'Mine');
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/gym');
  await editName(other, 'Theirs');
  await button(other, 'Save').click();
  await expect(region(other, 'Workout')).toContainText('Theirs');

  const alert = page.getByRole('dialog').getByRole('alert');
  await expect(alert).toContainText('There it is “Theirs”');
  await expect(button(page, 'Save')).toBeDisabled();
  await button(page, 'Keep mine').click();
  await expect(alert).toHaveCount(0);

  // Deleted there in the meantime: the correction is not lost
  await button(other, 'Delete').click();
  await expect(alert).toContainText('Another tab has deleted this workout');
  await button(page, 'Keep mine').click();
  await button(page, 'Save').click();
  await expect(region(page, 'Workout')).toContainText('Mine');
  await other.close();
});

test('a tree, a skill and a step', async ({ page }) => {
  await page.goto('/goals/roadmaps');
  await button(page, 'New roadmap').click();
  await page.getByLabel('Name', { exact: true }).fill('English');
  await page.keyboard.press('Enter');
  await expect(page.getByText('No skills in this roadmap yet')).toBeVisible();

  const addSkill = async (name: string, step: string) => {
    await button(page, 'Add a skill').click();
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('Step 1', { exact: true }).fill(step);
    await page.keyboard.press('Enter');
  };
  await addSkill('Basics', 'Take a course');
  await addSkill('Conversation', 'Talk for an hour');
  await expect(page.getByText('First: Basics', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^Basics, ready to start/ }).click();
  await button(page, 'Plan: Take a course').click();
  await button(page, 'Add').last().click();
  await expect(
    page.getByRole('listitem').getByText('Planned: Thu, 24 December').first(),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: 'Take a course' }).click();
  await expect(page.getByRole('status')).toContainText(
    'Ready to start: Conversation',
  );

  await page.getByLabel('New step').fill('Revise the tenses');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('checkbox', { name: 'Revise the tenses' }),
  ).toBeVisible();
  await page.reload();
  await button(page, 'English').click();
  await expect(
    page.getByRole('button', { name: /^Conversation,/ }),
  ).toBeVisible();
});

test('the year opens a day where a task can be added', async ({ page }) => {
  await page.goto('/planner/year');
  await button(page, 'Add a task').click();
  await page.getByLabel('What to do').fill('Sum up the year');
  await page.getByLabel('Day', { exact: true }).fill('2026-12-30');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: '30 December' }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Sum up the year' }),
  ).toBeVisible();
});
