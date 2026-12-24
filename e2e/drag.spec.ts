import { expect, test, type Locator, type Page } from '@playwright/test';

// Positions are measured, so nothing may glide.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name });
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

test.describe('мышь', () => {
  test.skip(({ isMobile }) => isMobile, 'только компьютер');

  test('линия дня: перенос, пересечение и отмена', async ({ page }) => {
    await page.goto('/');
    const hour = (await boxOf(page.locator('.ribbon-track'))).width / 16;
    const gym = button(page, /^Тренировка: верх тела, /);
    const block = gym.locator('.ribbon-block');

    // From 19:00 to 16:15, over the task at 16:00
    await pull(page, block, -2.75 * hour, 0);
    await expect(gym).toHaveAccessibleName(
      'Тренировка: верх тела, 16:15–17:30',
    );
    await expect(page.getByText(/пересекаются на 45 мин/)).toBeVisible();
    await page.mouse.up();
    await expect(status(page)).toContainText(
      'Тренировка: верх тела: Чт, 24 декабря, 16:15–17:30',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await button(page, 'Развести').click();
    await expect(gym).toHaveAccessibleName(/17:00–18:15$/);
    await expect(page.getByText(/пересекаются/)).toHaveCount(0);
    await button(page, 'Вернуть').click();
    await expect(gym).toHaveAccessibleName(/16:15–17:30$/);
  });

  test('линия дня: край, Escape, клавиатура, без времени', async ({ page }) => {
    await page.goto('/');
    const hour = (await boxOf(page.locator('.ribbon-track'))).width / 16;
    const gym = button(page, /^Тренировка: верх тела, /);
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
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(gym).toHaveAccessibleName(/18:45–20:30$/);
    await expect(gym).toBeFocused();

    // Down to the tray and back
    await pull(page, gym.locator('.ribbon-block'), 0, 160);
    await page.mouse.up();
    await expect(gym).toHaveCount(0);
    const chip = page
      .locator('.ribbon-chip')
      .filter({ hasText: 'Тренировка: верх тела' });
    await pull(page, chip, 300, -110);
    await page.mouse.up();
    await expect(gym).toBeVisible();
    await page.reload();
    await expect(gym).toBeVisible();
  });

  test('сетка по часам: другой день и время, во весь день, длительность', async ({
    page,
  }) => {
    await page.goto('/week/hours');
    const field = await boxOf(page.locator('.hours-field'));
    const column = field.width / 7;
    const task = button(page, /^Написать обобщённую/);
    await pull(page, task, column, 62 * 1.5, 0.3);
    await page.mouse.up();
    await expect(task).toHaveAccessibleName(/, 25 декабря, 17:30–18:30$/);

    await pull(page, task.locator('[data-edge]'), 0, 31);
    await page.mouse.up();
    await expect(task).toHaveAccessibleName(/, 25 декабря, 17:30–19:00$/);

    await task.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await expect(task).toHaveAccessibleName(/, 26 декабря, 17:15–18:45$/);

    const from = await boxOf(task);
    const head = await boxOf(page.getByRole('link', { name: '23 декабря' }));
    await pull(
      page,
      task,
      head.x + 20 - (from.x + from.width / 2),
      head.y + 20 - (from.y + from.height / 2),
    );
    await page.mouse.up();
    await expect(status(page)).toContainText('Ср, 23 декабря');
    await expect(task).toHaveAccessibleName(/ограничением$/); // a chip now
  });

  test('нажатие на пустой час открывает новое дело', async ({ page }) => {
    await page.goto('/week/hours');
    const field = await boxOf(page.locator('.hours-field'));
    const lunch = await boxOf(page.getByText('15:00', { exact: true }));
    await page.mouse.click(field.x + field.width * 0.93, lunch.y + 25);
    await expect(page.getByLabel('День')).toHaveValue('2026-12-27');
    await expect(page.getByLabel('Время')).toHaveValue('15:00');
  });

  test('месяц: перенос на другой день', async ({ page }) => {
    await page.goto('/week/month');
    await expect(
      page.getByRole('heading', { level: 1, name: 'декабрь 2026' }),
    ).toBeVisible();
    const target = page.locator('[data-drop="2026-12-30"]');
    await button(page, /Созвон с рекрутером/).dragTo(target);
    await expect(target.getByText('Созвон с рекрутером')).toBeVisible();
    await button(page, 'Следующий месяц').click();
    await expect(page).toHaveURL(/day=2027-01-01/);
  });
});

test('палец: долгое нажатие поднимает дело, быстрый жест листает', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'только телефон');
  await page.goto('/week');
  const day = (name: string) => page.getByRole('region', { name });
  const task = day('Вторник, 22 декабря').getByRole('listitem').first();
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
  const to = await boxOf(day('Понедельник, 21 декабря'));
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
  await expect(page.locator('.ghost')).toContainText('Пн, 21 декабря');
  await fire('pointerup', x, end);
  await expect(
    day('Понедельник, 21 декабря').getByText('Тренировка'),
  ).toBeVisible();
});
