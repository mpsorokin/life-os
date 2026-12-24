import { expect, test, type Page } from '@playwright/test';

// На каждой странице добавляем своё, правим и проверяем после перезагрузки.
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

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const day = (page: Page, name: string) => page.getByRole('region', { name });

test('быстрый ввод и окно дела', async ({ page }) => {
  await page.goto('/week');
  await page.getByLabel('Быстро добавить дело').fill('созвон сб в 11');
  await expect(page.getByText('Личное, Сб, 26 декабря, 11:00')).toBeVisible();
  await page.keyboard.press('Enter');
  const saturday = day(page, 'Суббота, 26 декабря');
  await saturday.getByText('Созвон').click();

  const dialog = page.getByRole('dialog', { name: 'Дело' });
  await dialog.getByLabel('Что сделать').fill('Созвон с командой');
  await dialog.getByLabel('День').fill('2026-12-27');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();
  await page.reload();
  const sunday = day(page, 'Воскресенье, 27 декабря');
  await expect(sunday.getByText('Созвон с командой')).toBeVisible();

  await sunday.getByText('Созвон с командой').click();
  await button(page, 'Удалить').click();
  await expect(sunday.getByText('Созвон с командой')).toHaveCount(0);
  await button(page, 'Вернуть').click();
  await expect(sunday.getByText('Созвон с командой')).toBeVisible();
});

test('дело на день недели и перетаскивание в «Без даты»', async ({
  page,
  isMobile,
}) => {
  await page.goto('/week');
  const friday = day(page, 'Пятница, 25 декабря');
  await friday.getByRole('button', { name: 'Добавить' }).click();
  await page.getByLabel('Что сделать').fill('Купить билеты');
  await page.keyboard.press('Enter');
  const task = friday
    .getByRole('listitem')
    .filter({ hasText: 'Купить билеты' });
  await expect(task).toBeVisible();
  if (isMobile) return; // на телефоне день меняют в окне дела
  const inbox = day(page, 'Без даты');
  await task.dragTo(inbox);
  await expect(inbox.getByText('Купить билеты')).toBeVisible();
});

test('новая привычка', async ({ page }) => {
  await page.goto('/habits');
  await button(page, 'Новая привычка').click();
  await page.getByLabel('Название').fill('Растяжка');
  await page.getByLabel('Сколько раз в день').fill('2');
  await page.getByLabel('Чего').fill('раза');
  await page.keyboard.press('Enter');
  const cell = page.getByRole('button', { name: /^Растяжка, 24 декабря/ });
  await cell.click();
  await expect(cell).toHaveAccessibleName('Растяжка, 24 декабря: 1 из 2');
  await cell.click();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Изменить: Растяжка').click();
  await button(page, 'Удалить').click();
  await expect(cell).toHaveCount(0);
});

test('тренировка и вес', async ({ page }) => {
  await page.goto('/gym');
  await button(page, 'Начать тренировку').click();
  await page.getByLabel('Подтягивания, подход 1').fill('10');
  await page.getByLabel('Новое упражнение').fill('Планка');
  await page.keyboard.press('Enter');
  await page.getByLabel('Планка, подход 1').fill('60');
  await page.reload();
  await expect(page.getByLabel('Подтягивания, подход 1')).toHaveValue('10');
  await button(page, 'Закончить тренировку').click();
  await expect(page.getByRole('status')).toContainText(
    'Тренировка записана. Открылось: С весом',
  );
  await expect(
    page.getByRole('heading', { name: 'Тренировка, Чт, 24 декабря' }),
  ).toBeVisible();

  const weight = page.getByLabel('Вес, кг');
  await weight.fill('79,4');
  await weight.press('Enter');
  await expect(button(page, 'Обновить')).toBeVisible();
  await page.reload();
  await expect(weight).toHaveValue('79,4');
});

test('дерево, навык и шаг', async ({ page }) => {
  await page.goto('/tree');
  await button(page, 'Новое дерево').click();
  await page.getByLabel('Название').fill('Английский');
  await page.keyboard.press('Enter');
  await expect(page.getByText('пока нет навыков')).toBeVisible();

  const addSkill = async (name: string, step: string) => {
    await button(page, 'Добавить навык').click();
    await page.getByLabel('Название').fill(name);
    await page.getByLabel('Шаг 1', { exact: true }).fill(step);
    await page.keyboard.press('Enter');
  };
  await addSkill('Основы', 'Пройти курс');
  await addSkill('Разговор', 'Поговорить час');
  await expect(page.getByText('Сначала: Основы')).toBeVisible();

  await page.getByRole('button', { name: /^Основы, можно начинать/ }).click();
  await button(page, 'В план: Пройти курс').click();
  await button(page, 'Добавить').last().click();
  await expect(page.getByText('В плане: Чт, 24 декабря')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Пройти курс' }).click();
  await expect(page.getByRole('status')).toContainText('Открылось: Разговор');

  await page.getByLabel('Новый шаг').fill('Повторить времена');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('checkbox', { name: 'Повторить времена' }),
  ).toBeVisible();
  await page.reload();
  await button(page, 'Английский').click();
  await expect(page.getByRole('button', { name: /^Разговор,/ })).toBeVisible();
});

test('год открывает день, где можно добавить дело', async ({ page }) => {
  await page.goto('/year');
  await button(page, 'Добавить дело').click();
  await page.getByLabel('Что сделать').fill('Подвести итоги');
  await page.getByLabel('День').fill('2026-12-30');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: '30 декабря' }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Подвести итоги' }),
  ).toBeVisible();
});
