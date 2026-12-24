import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('виды плана сохраняют день и не шире экрана', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
  await page.goto('/week?day=2027-02-03');
  const views = page.getByRole('navigation', { name: 'Вид плана' });
  for (const [name, title] of [
    ['Часы', '1 февраля – 7 февраля'],
    ['Месяц', 'февраль 2027'],
    ['Дни', '1 февраля – 7 февраля'],
  ] as const) {
    await views.getByRole('link', { name }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.goto('/week/nonsense');
  await expect(page).toHaveURL(/\/week$/);
});

test('цель: шаг попадает в план и закрывается вместе с делом', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
  await page.goto('/year');
  await page.getByRole('link', { name: 'Цели' }).click();
  await button(page, 'Новая цель').click();
  await page.getByLabel('Чего хочу').fill('Выучить испанский');
  await page.keyboard.press('Enter');
  const goal = page.getByRole('region', { name: 'Выучить испанский' });
  await goal.getByLabel(/^Новый шаг/).fill('Пройти первый урок');
  await page.keyboard.press('Enter');
  await goal.getByLabel('Месяц: Пройти первый урок').selectOption('январь');
  expect(await noSideScroll(page)).toBe(true);

  await button(page, 'В план: Пройти первый урок').click();
  await button(page, 'Добавить').click();
  await expect(goal.getByText('В плане: Чт, 24 декабря')).toBeVisible();

  await page.getByRole('link', { name: 'Сегодня' }).click();
  await page.getByRole('checkbox', { name: 'Пройти первый урок' }).click();
  await page.goto('/year/goals');
  await expect(
    goal.getByRole('checkbox', { name: 'Пройти первый урок' }),
  ).toBeChecked();
  await expect(goal.getByText('100%')).toBeVisible();

  await button(page, 'Изменить: Выучить испанский').click();
  await button(page, 'Удалить').click();
  await expect(goal).toHaveCount(0);
  await button(page, 'Вернуть').click();
  await expect(goal).toBeVisible();
});

test('фокус идёт на других страницах и после перезагрузки', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-24T14:10:00+03:00') });
  await page.goto('/');
  await expect(page.getByText('25 мин сегодня')).toBeVisible();
  await button(page, 'Начать фокус').click();
  await page.clock.fastForward('05:00');
  await expect(page.getByRole('timer')).toHaveText('20:00');

  await button(page, 'Пауза').click();
  await page.clock.fastForward('10:00');
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText('20:00');

  await button(page, 'Начать фокус').click();
  await page.getByRole('link', { name: 'Зал' }).click();
  await page.clock.fastForward('20:01');
  await expect(page.getByRole('status')).toContainText(
    'Фокус: 25 мин записано',
  );
  await page.getByRole('link', { name: 'Сегодня' }).click();
  await expect(page.getByText('50 мин сегодня')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('25:00');
});
