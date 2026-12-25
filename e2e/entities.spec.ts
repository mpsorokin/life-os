import { button, expect, NOW, region, test } from './fixtures.ts';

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
