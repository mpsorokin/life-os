import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const NOW = new Date('2026-12-24T14:10:00+03:00');
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name });
const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true });
const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('доска: карточка переносится мышью в нужное место', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'только компьютер');
  await page.clock.setFixedTime(NOW);
  // Both cards have to be on the screen at once.
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.goto('/work');
  const card = page.locator('[data-card=k2]');
  await card.scrollIntoViewIfNeeded();
  const from = await card.boundingBox();
  const to = await page.locator('[data-card=k1]').boundingBox();
  if (!from || !to) throw new Error('not on the screen');
  await page.mouse.move(from.x + 90, from.y + 25);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 200, { steps: 5 });
  await page.mouse.move(to.x + 60, to.y + 8, { steps: 5 });
  await page.mouse.up();
  await expect(
    region(page, 'В работе').getByRole('listitem').first(),
  ).toContainText('Форма заказа столика');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await card.dragTo(region(page, 'Готово'));
  await page.reload();
  await expect(
    region(page, 'Готово').getByText('Форма заказа столика'),
  ).toBeVisible();
});

test('доска: стрелки двигают карточку, фокус идёт за ней', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?project=p1');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Сайт кофейни' }),
  ).toBeVisible();
  // Two tasks and the nearest call of a weekly one
  await expect(page.locator('[data-card]')).toHaveCount(3);

  const card = page.locator('[data-card=k2]').getByRole('button').first();
  await card.focus();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Форма заказа столика, В работе');
  await expect(card).toBeFocused();
  const doing = region(page, 'В работе').getByRole('listitem');
  await expect(doing.first()).toContainText('Форма заказа');
  await page.keyboard.press('ArrowDown');
  await expect(doing.last()).toContainText('Форма заказа');
  await expect(card).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Форма заказа столика, Готово');
});

test('новый проект, дело в нём и учёт времени', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/work/projects');
  await button(page, 'Новый проект').click();
  await page.getByLabel('Название').fill('Лендинг');
  await page.getByLabel('Ставка в час').fill('12,50');
  await page.getByLabel('Валюта').selectOption('EUR');
  await button(page, 'Добавить').click();
  const project = region(page, 'Лендинг');
  await expect(project).toContainText(/12,50\s€ в час/);
  expect(await noSideScroll(page)).toBe(true);

  await project.getByRole('link', { name: 'Доска' }).click();
  await button(page, 'Добавить в «Сделать»').click();
  await page.getByLabel('Что сделать').fill('Первый экран');
  await page.keyboard.press('Enter');
  await button(page, 'Засечь время: Первый экран').click();

  // The timer goes on on every page and after a reload.
  const timer = region(page, 'Идёт учёт времени');
  await page.clock.fastForward('30:00');
  await page.getByRole('link', { name: 'Привычки' }).click();
  await expect(timer).toContainText('Первый экран');
  await page.reload();
  await page.clock.fastForward('30:00');
  await expect(timer.getByRole('timer')).toHaveText(/^1:00:0\d$/);
  await timer.getByRole('button', { name: 'Остановить' }).click();
  await expect(timer).toHaveCount(0);

  await page.goto('/work/time');
  await expect(region(page, 'Записи')).toContainText('Первый экран');
  await expect(region(page, 'По проектам')).toContainText(/12,50\s€/);
});

test('счёт из времени: правка, печать, удаление', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printed = document.title;
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.goto('/work/invoices');
  await button(page, /Счёт по проекту «Сайт кофейни»/).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Счёт 2026-002' }),
  ).toBeVisible();
  const sheet = page.getByRole('article');
  await expect(sheet).toContainText(/Итого 11\s000\s₽/);
  await page.getByLabel('Строка 1: количество').fill('4,5');
  await page.getByLabel('Кому').fill('ООО «Утро»');
  await expect(sheet).toContainText(/Итого 12\s000\s₽/);
  await expect(sheet).toContainText('ООО «Утро»');
  expect(await noSideScroll(page)).toBe(true);

  const title = await page.title();
  await button(page, 'Печать или PDF').click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-printed',
    'Счёт 2026-002',
  );
  expect(await page.title()).toBe(title);

  // Only the sheet gets on paper.
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(region(page, 'Данные счёта')).toBeHidden();
  await expect(page.locator('.main-nav')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  await page.goto('/work/invoices');
  await expect(page.getByText(/Ждут оплаты: 12\s000\s₽/)).toBeVisible();
  await expect(button(page, /Счёт по проекту/)).toHaveCount(0);
  await page.getByRole('link', { name: /2026-002/ }).click();
  await button(page, 'Удалить счёт').click();
  await expect(button(page, /Счёт по проекту/)).toBeVisible();
  await button(page, 'Вернуть').click();
  await expect(page.getByRole('link', { name: /2026-002/ })).toBeVisible();
});

for (const accent of ['Терракота', 'Фиалка'])
  test(`печать всегда светлая, даже из тёмной темы: ${accent}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(NOW);
    // Every colour that shows on paper, element by element
    const printed = async () => {
      await page.emulateMedia({ media: 'print' });
      const colours = await page.locator('.app').evaluate((app) =>
        [document.documentElement, document.body, ...app.querySelectorAll('*')]
          .filter((el) => el.checkVisibility())
          .map((el) => {
            const css = getComputedStyle(el);
            return [
              el.className,
              css.color,
              css.backgroundColor,
              css.backgroundImage,
              css.borderTopColor,
            ].join(' ');
          }),
      );
      await page.emulateMedia({ media: 'screen' });
      return colours;
    };
    const dark = button(page, 'Тёмная тема');
    await page.goto('/');
    await button(page, accent).click();
    for (const path of [
      '/',
      '/week',
      '/week/hours',
      '/week/month',
      '/work',
      '/work/time',
      '/work/invoices/v1',
    ]) {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
      const light = await printed();
      expect(light.length).toBeGreaterThan(20);
      await dark.click();
      await expect(dark).toHaveAttribute('aria-pressed', 'true');
      expect(await printed(), path).toEqual(light);
      await dark.click();
    }
  });

test('запись времени вручную через полночь', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work/time');
  await button(page, 'Вручную').click();
  await page.getByLabel('Чем занимались').fill('Ночной выпуск');
  await page.getByLabel('Начало').fill('23:30');
  await page.getByLabel('Конец').fill('00:15');
  await button(page, 'Добавить').click();
  const list = region(page, 'Записи');
  await expect(list).toContainText('Ночной выпуск');
  await expect(list).toContainText('45 мин');
  await button(page, /^Ночной выпуск/).click();
  await button(page, 'Удалить').click();
  await expect(list).not.toContainText('Ночной выпуск');
});
