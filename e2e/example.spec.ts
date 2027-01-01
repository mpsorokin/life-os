import { expect, taskCheckbox, test } from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
});

test('the example is labelled, marks are kept', async ({ page }) => {
  await page.goto('/');
  const demo = page.getByText('Demo data', { exact: true });
  await demo.click();
  await expect(
    page.getByText('This is an example with made-up data.'),
  ).toBeVisible();
  await expect(page.locator('.agenda > .card-top')).toContainText('1 of 5');
  await demo.click();
  const strip = page.locator('.day-strip > button');
  if (await strip.isVisible()) await strip.click();
  await expect(page.getByText(/^24%/)).toBeVisible();

  await (await taskCheckbox(page, 'Pick up a parcel')).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click(); // the main task
  await page.getByRole('button', { name: 'Water: more' }).click();
  await page.reload();
  await expect(page.locator('.agenda > .card-top')).toContainText('3 of 5');
  await expect(page.getByText('4 of 8 glasses')).toBeVisible();
  await expect(await taskCheckbox(page, 'Pick up a parcel')).toBeChecked();
});

test('the example can be removed and brought back', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByText('This is an example')).toHaveCount(0);
  await expect(page.getByText('Review closures and this')).toHaveCount(0);
  await expect(page.getByText('0 of 8 glasses')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.agenda > .card-top')).toContainText('1 of 5');
});
