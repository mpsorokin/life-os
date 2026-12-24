import { expect, test, type Page } from '@playwright/test';

// Любая ошибка на странице проваливает тест.
const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // Поздний вечер в Москве: в UTC ещё другой час, а день должен быть местным.
  await page.clock.setFixedTime(new Date('2026-12-31T23:30:00+03:00'));
});
test.afterEach(() => expect(errors).toEqual([]));

const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Разделы' });
const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('«Сегодня» показывает местный день и листает недели через год', async ({
  page,
}) => {
  await page.goto('/');
  await expect(heading(page, 'Добрый вечер')).toBeVisible();
  await expect(page.getByText('Четверг, декабрь')).toBeVisible();
  const today = page.getByRole('button', {
    name: 'Четверг, 31 декабря, сегодня',
  });
  await expect(today).toHaveAttribute('aria-current', 'date');

  await page.getByRole('button', { name: 'Пятница, 1 января' }).click();
  await expect(heading(page, 'План на день')).toBeVisible();
  await expect(page).toHaveURL(/day=2027-01-01/);
  await page.reload();
  await expect(heading(page, 'План на день')).toBeVisible();

  await page.getByRole('button', { name: 'Следующая неделя' }).press('Enter');
  await expect(page).toHaveURL(/day=2027-01-08/);
  await nav(page).getByRole('link', { name: 'Сегодня' }).click();
  await expect(heading(page, 'Добрый вечер')).toBeVisible();
});

test('смахивание листает неделю', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'только телефон');
  await page.goto('/');
  const week = page.getByRole('group', { name: 'Неделя' });
  await expect(week).toBeVisible();
  const swipe = (from: number, to: number) =>
    week.evaluate(
      (el, [x1, x2]) => {
        const fire = (type: string, x: number | undefined) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          const points = [{ clientX: x, clientY: 0 }];
          Object.assign(event, { touches: points, changedTouches: points });
          el.dispatchEvent(event);
        };
        fire('touchstart', x1);
        fire('touchend', x2);
      },
      [from, to],
    );
  await swipe(300, 100);
  await expect(page).toHaveURL(/day=2027-01-07/);
  await swipe(100, 300);
  await expect(heading(page, 'Добрый вечер')).toBeVisible();
  await swipe(100, 120); // случайное движение пальца
  await expect(heading(page, 'Добрый вечер')).toBeVisible();
});

test('все разделы открываются и не шире экрана', async ({ page }) => {
  await page.goto('/');
  expect(await noSideScroll(page)).toBe(true);
  for (const [name, title] of [
    ['Неделя', '28 декабря – 3 января'],
    ['Привычки', 'Привычки'],
    ['Зал', 'Зал и вес'],
    ['Дерево', 'Дерево'],
    ['Год', '2026'],
  ] as const) {
    const link = nav(page).getByRole('link', { name, exact: true });
    await link.click();
    await expect(heading(page, title)).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.goto('/no-such-page');
  await expect(heading(page, 'Добрый вечер')).toBeVisible();
});

test('цвет сохраняется после перезагрузки', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Хвоя' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Хвоя' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.hero')).toHaveCSS(
    'background-color',
    'rgb(47, 102, 85)',
  );
});

test('цели нажатия не меньше 44px на телефоне', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'только телефон');
  for (const path of ['/', '/week', '/habits', '/gym', '/tree', '/year']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const small = await page
      .locator('a, button, input:not([type=checkbox]), select')
      .evaluateAll((all) =>
        all
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          // Семь дней на экране 390px: ширина дня около 44px.
          .filter(({ box }) => box.height < 44 || box.width < 40)
          .map(
            ({ el, box }) =>
              `${el.outerHTML.slice(0, 80)} ${box.width}x${box.height}`,
          ),
      );
    expect(small, path).toEqual([]);
  }
});
