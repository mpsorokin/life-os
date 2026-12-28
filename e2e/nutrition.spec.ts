import { button, expect, NOW, test } from './fixtures.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('typed targets stay when the start date changes', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/lifestyle/nutrition');
  await button(page, 'Set targets').click();
  const dialog = page.getByRole('dialog', { name: 'Targets of a day' });
  const calories = dialog.getByLabel('Calories, kcal');
  await calories.fill('2100');
  await calories.blur();
  await dialog.getByLabel('From').fill('2026-12-23');
  await expect(calories).toHaveValue('2100');
  await expect(button(page, 'Save')).toBeEnabled();
});
