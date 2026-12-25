import { expect, test, type Page } from '@playwright/test';

// Weeks, deadlines, repeats, own columns and the timer of a task
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const NOW = new Date('2026-12-24T14:10:00+03:00');
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true });
const box = (page: Page, name: string) =>
  page.getByRole('checkbox', { name, exact: true });
const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('дело на неделю и дело со сроком', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await button(page, 'Добавить на неделю').click();
  await page.getByLabel('Что сделать').fill('Разобрать шкаф');
  await expect(page.getByLabel('Какая неделя')).toHaveValue('2026-12-21');
  await page.keyboard.press('Enter');
  const week = region(page, 'За неделю');
  await expect(week.getByText('Разобрать шкаф')).toBeVisible();

  await button(page, 'Добавить дело').click();
  await page.getByLabel('Что сделать').fill('Сдать отчёт');
  await button(page, 'Без даты').click();
  await page.getByLabel('Срок, если есть').fill('2026-12-24');
  await page.getByLabel('До какого часа').fill('14:00');
  await page.keyboard.press('Enter');
  const deadlines = region(page, 'Сроки');
  await expect(deadlines).toContainText('до 24 декабря, 14:00');
  expect(await noSideScroll(page)).toBe(true);

  await page.goto('/week');
  await expect(
    region(page, 'Четверг, 24 декабря').getByText('Сдать отчёт'),
  ).toBeVisible();
  await expect(week.getByText('Разобрать шкаф')).toBeVisible();
  await page.goto('/week?day=2026-12-30');
  await expect(week.getByText('Разобрать шкаф')).toHaveCount(0);

  // Not done in time, both are still seen on Today.
  await page.clock.setFixedTime(new Date('2026-12-29T09:00:00+03:00'));
  await page.goto('/');
  await expect(week.getByText('Разобрать шкаф')).toBeVisible();
  await box(page, 'Сдать отчёт').click();
  await expect(deadlines.getByText('Сдать отчёт')).toHaveCount(0);
});

test('дело недели переносится на день и обратно', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'только компьютер');
  await page.clock.setFixedTime(NOW);
  await page.goto('/week');
  const title = 'Подготовить вопросы к собеседованию';
  const friday = region(page, 'Пятница, 25 декабря');
  const week = region(page, 'За неделю');
  const row = page.getByRole('listitem').filter({ hasText: title });
  await row.dragTo(friday);
  await expect(friday.getByText(title)).toBeVisible();
  await expect(week.getByText(title)).toHaveCount(0);
  await row.dragTo(week);
  await expect(week.getByText(title)).toBeVisible();
  await expect(page.getByRole('status')).toContainText(
    'на неделе 21–27 декабря',
  );
});

test('повтор: одно выполнено, следующие изменены и отменены', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page
    .getByLabel('Быстро добавить дело')
    .fill('Планёрка каждый день 9:00');
  await expect(
    page.getByText('Личное, Чт, 24 декабря, 09:00, каждый день'),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await box(page, 'Планёрка').click();
  await expect(box(page, 'Планёрка')).toBeChecked();
  await page.goto('/?day=2026-12-25');
  await expect(box(page, 'Планёрка')).not.toBeChecked();

  // From the 26th on it has another name, the 25th keeps the old one.
  await page.goto('/?day=2026-12-26');
  await page.getByRole('button', { name: /^Планёрка\s*09:00/ }).click();
  const repeat = page.getByRole('combobox', { name: 'Повтор', exact: true });
  await expect(repeat).toHaveCount(0);
  await button(page, 'Это и следующие').click();
  await page.getByLabel('Что сделать').fill('Созвон команды');
  await page.getByLabel('Раз в сколько дней').selectOption('2');
  await button(page, 'Сохранить').click();
  await page.goto('/week?day=2026-12-28');
  await expect(page.getByText('Созвон команды')).toHaveCount(4);
  await expect(page.getByText('Планёрка')).toHaveCount(0);
  await page.goto('/?day=2026-12-25');
  await expect(box(page, 'Планёрка')).toBeVisible();

  // One is removed, then all from some day on.
  await page.goto('/?day=2026-12-28');
  const call = page.getByRole('button', { name: /^Созвон команды\s*09:00/ });
  await call.click();
  await button(page, 'Удалить').click();
  await expect(box(page, 'Созвон команды')).toHaveCount(0);
  await page.goto('/?day=2026-12-30');
  await call.click();
  await button(page, 'Это и следующие').click();
  await button(page, 'Удалить').click();
  await expect(box(page, 'Созвон команды')).toHaveCount(0);
  await page.goto('/?day=2027-01-01');
  await expect(box(page, 'Созвон команды')).toHaveCount(0);
  await page.goto('/?day=2026-12-26');
  await expect(box(page, 'Созвон команды')).toBeVisible();
});

test('повтор по дням недели через окно дела', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await button(page, 'Добавить дело').click();
  await page.getByLabel('Что сделать').fill('Растяжка');
  await page
    .getByRole('combobox', { name: 'Повтор', exact: true })
    .selectOption('week');
  const days = page.getByRole('group', { name: 'Дни повтора' });
  await expect(days.getByRole('button', { name: 'Чт' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await days.getByRole('button', { name: 'Сб' }).click();
  await page.getByLabel('Повторять до').fill('2026-12-31');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Добавить').click();
  await page.goto('/week');
  await expect(page.getByText('Растяжка')).toHaveCount(2);
  await page.goto('/week?day=2026-12-28');
  await expect(page.getByText('Растяжка')).toHaveCount(1);
});

test('свои колонки проекта и дорожки', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?project=p1');
  await button(page, 'Настроить колонки: Сайт кофейни').click();
  await button(page, 'Ещё колонка').click();
  await page.getByLabel('Колонка 3', { exact: true }).fill('На проверке');
  await page.getByLabel('Колонка 1', { exact: true }).fill('Очередь');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Сохранить').click();
  await expect(region(page, 'Очередь')).toContainText('Форма заказа столика');

  const card = page.locator('[data-card=k2]').getByRole('button').first();
  await card.focus();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Форма заказа столика, В работе');
  await expect(card).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Форма заказа столика, На проверке');
  await expect(card).toBeFocused();
  await page.reload();
  await expect(region(page, 'На проверке')).toContainText('Форма заказа');

  // On the common board it is in progress, in the lanes it is in its column.
  await page.getByLabel('Проект', { exact: true }).selectOption('all');
  await expect(region(page, 'В работе')).toContainText('Форма заказа');
  await page.getByLabel('Проект', { exact: true }).selectOption('lanes');
  await expect(region(page, 'Сайт кофейни: На проверке')).toContainText(
    'Форма заказа',
  );
  await expect(region(page, 'Без проекта: Сделать')).toContainText(
    'Обновить резюме',
  );
  expect(await noSideScroll(page)).toBe(true);

  // Without its column the card stays on the board.
  await button(page, 'Настроить колонки: Сайт кофейни').click();
  await button(page, 'Убрать: На проверке').click();
  await button(page, 'Сохранить').click();
  await expect(region(page, 'Сайт кофейни: В работе')).toContainText(
    'Форма заказа',
  );
});

test('карточка, перенесённая на другую дорожку, меняет проект', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'только компьютер');
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?lanes');
  const target = region(page, 'Свой планер: В работе');
  await page.locator('[data-card=k2]').dragTo(target);
  await expect(target).toContainText('Форма заказа столика');
  await expect(target).toContainText('Свой планер');
});

test('таймер дела и слоты по часам', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await button(page, 'Засечь время: Забрать посылку').click();
  await page.clock.fastForward('45:00');
  await button(page, 'Остановить время: Забрать посылку').click();
  await expect(region(page, 'Идёт учёт времени')).toHaveCount(0);

  await page.getByRole('button', { name: 'Забрать посылку Личное' }).click();
  const spent = region(page, 'Учёт времени');
  await expect(spent).toContainText('Чт, 24 декабря, 14:10–14:55');
  await expect(spent).toContainText('45 мин');
  await button(page, 'Закрыть').click();

  await page.goto('/work/time');
  await button(page, 'По часам').click();
  await page
    .getByRole('button', { name: 'Забрать посылку, 24 декабря, 14:10–14:55' })
    .click();
  await page.getByLabel('Конец').fill('15:30');
  await button(page, 'Сохранить').click();
  await expect(
    page.getByRole('button', { name: /^Забрать посылку, .*14:10–15:30$/ }),
  ).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});
