import type { Locator } from '@playwright/test';
import {
  button,
  expect,
  heading,
  NOW,
  openPlannerDay,
  region,
  showWholeWeek,
  standaloneLine,
  test,
  type Page,
} from './fixtures.ts';

// Positions are measured, so nothing may glide.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const status = (page: Page) => page.getByRole('status');

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not on the screen');
  return box;
}

// Grabs a point of an element and moves it by some pixels. Leaves it held.
async function pull(
  page: Page,
  from: Locator,
  dx: number,
  dy: number,
  at = 0.5,
) {
  await from.scrollIntoViewIfNeeded();
  const box = await boxOf(from);
  const x = box.x + box.width * at;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
}

test.describe('mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');

  test('day line: moving, overlap, undo, edge, Escape, keyboard, no time', async ({
    page,
  }) => {
    await page.goto('/');
    await standaloneLine(page);
    const hour = (await boxOf(page.locator('.ribbon-track'))).width / 16;
    const gym = button(page, /^Workout: upper body, /);
    const block = gym.locator('.ribbon-block');

    // From 19:00 to 16:15, over the task at 16:00
    await pull(page, block, -2.75 * hour, 0);
    await expect(gym).toHaveAccessibleName('Workout: upper body, 16:15–17:30');
    await expect(page.getByText(/overlap by 45 min/)).toBeVisible();
    await page.mouse.up();
    await expect(status(page)).toContainText(
      'Workout: upper body: Thu, 24 December, 16:15–17:30',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await button(page, 'Move apart').click();
    await expect(gym).toHaveAccessibleName(/17:00–18:15$/);
    await expect(page.getByText(/overlap by/)).toHaveCount(0);
    await button(page, 'Undo').click();
    await expect(gym).toHaveAccessibleName(/16:15–17:30$/);
    await expect(region(page, 'Gym this week')).toContainText(
      'Workout: upper body Today, 16:15–17:30',
    );
    await pull(page, gym.locator('.ribbon-block'), 2.75 * hour, 0);
    await page.mouse.up();
    await expect(gym).toHaveAccessibleName(/19:00–20:15$/);
    const edge = gym.locator('[data-edge=end]');

    await pull(page, edge, 0.75 * hour, 0);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(gym).toHaveAccessibleName(/19:00–20:15$/);
    await pull(page, edge, 0.75 * hour, 0);
    await page.mouse.up();
    await expect(gym).toHaveAccessibleName(/19:00–21:00$/);

    await gym.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(gym).toHaveAccessibleName(/18:45–20:45$/);
    await expect(region(page, 'Gym this week')).toContainText(
      'Today, 18:45–20:45',
    );
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(gym).toHaveAccessibleName(/18:45–20:30$/);
    await expect(gym).toBeFocused();

    // Down to the tray and back
    await pull(page, gym.locator('.ribbon-block'), 0, 160);
    await page.mouse.up();
    await expect(gym).toHaveCount(0);
    const chip = page
      .locator('.ribbon-chip')
      .filter({ hasText: 'Workout: upper body' });
    await pull(page, chip, 300, -110);
    await page.mouse.up();
    await expect(gym).toBeVisible();
    await page.reload();
    await expect(gym).toBeVisible();
  });

  test('hour grid: another day and time, all day, length', async ({ page }) => {
    await page.goto('/planner/hours');
    const field = await boxOf(page.locator('.hours-field'));
    const lunch = await boxOf(page.getByText('15:00', { exact: true }));
    await page.mouse.click(field.x + field.width * 0.93, lunch.y + 25);
    await expect(page.getByLabel('Day', { exact: true })).toHaveValue(
      '2026-12-27',
    );
    await expect(page.getByLabel('Time', { exact: true })).toHaveValue('15:00');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const column = field.width / 7;
    const task = button(page, /^Write a generic/);
    await pull(page, task, column, 62 * 1.5, 0.3);
    await page.mouse.up();
    await expect(task).toHaveAccessibleName(/, 25 December, 17:30–18:30$/);

    await pull(page, task.locator('[data-edge]'), 0, 31);
    await page.mouse.up();
    await expect(task).toHaveAccessibleName(/, 25 December, 17:30–19:00$/);

    await task.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await expect(task).toHaveAccessibleName(/, 26 December, 17:15–18:45$/);

    const from = await boxOf(task);
    const head = await boxOf(page.getByRole('link', { name: '23 December' }));
    await pull(
      page,
      task,
      head.x + 20 - (from.x + from.width / 2),
      head.y + 20 - (from.y + from.height / 2),
    );
    await page.mouse.up();
    await expect(status(page)).toContainText('Wed, 23 December');
    await expect(task).toHaveAccessibleName(/constraint$/); // a chip now
  });

  test('month: moving to another day', async ({ page }) => {
    await page.goto('/planner/month');
    await expect(heading(page, 'December 2026')).toBeVisible();
    const target = page.locator('[data-drop="2026-12-30"]');
    await button(page, /Call with a recruiter/).dragTo(target);
    await expect(target.getByText('Call with a recruiter')).toBeVisible();
    await button(page, 'Next month').click();
    await expect(page).toHaveURL(/day=2027-01-01/);
  });
});

test('finger: a long press lifts a task, a quick swipe scrolls', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phone only');
  await page.goto('/planner');
  await openPlannerDay(page, 'Tuesday, 22 December');
  await showWholeWeek(page);
  const task = region(page, 'Tuesday, 22 December')
    .getByRole('listitem')
    .first();
  // The middle of the screen: the menu covers the bottom.
  await task.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const fire = (type: string, x: number, y: number) =>
    page.evaluate(
      ([name, clientX, clientY]) => {
        const target = document.elementFromPoint(clientX, clientY) ?? document;
        target.dispatchEvent(
          new PointerEvent(name, {
            clientX,
            clientY,
            pointerId: 7,
            pointerType: 'touch',
            isPrimary: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
      [type, x, y] as const,
    );
  const from = await boxOf(task);
  const to = await boxOf(region(page, 'Monday, 21 December'));
  const [x, y] = [from.x + 120, from.y + 25];
  const end = Math.max(to.y + 30, 100);

  // A quick swipe
  await fire('pointerdown', x, y);
  await fire('pointermove', x, y - 40);
  await expect(page.locator('.ghost')).toHaveCount(0);
  await fire('pointerup', x, y - 40);

  await fire('pointerdown', x, y);
  await expect(page.locator('.ghost')).toBeVisible();
  await fire('pointermove', x, end);
  await expect(page.locator('.ghost')).toContainText('Mon, 21 December');
  await fire('pointerup', x, end);
  await expect(
    region(page, 'Monday, 21 December').getByText('Workout'),
  ).toBeVisible();
});
