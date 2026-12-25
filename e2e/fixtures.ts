import { expect, test as base, type Page } from '@playwright/test';

export { expect, type Page };

// Any error on the page or in its console fails the test.
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

// The Thursday of the built-in example, in the time zone of playwright.config.ts
export const NOW = new Date('2026-12-24T14:10:00+03:00');

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
export const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true });
export const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });
export const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// Opens a section of the settings from any page
export async function openSettings(page: Page, section: string) {
  await button(page, 'My account').click();
  await button(page, 'Settings').click();
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: section })
    .click();
}

export async function chooseColours(page: Page, name: string) {
  await openSettings(page, 'Appearance');
  await button(page, name).click();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
