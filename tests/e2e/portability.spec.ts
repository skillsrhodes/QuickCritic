import { expect, test } from '@playwright/test';
import { BEHEMOTH, review } from './helpers';

test('a direct review link and all its assets load', async ({ page, baseURL }) => {
  const failed: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  const response = await page.goto(review(BEHEMOTH.slug));
  await page.waitForLoadState('networkidle');

  expect(response?.status()).toBe(200);
  expect(failed).toEqual([]);
  await expect(page.getByRole('heading', { level: 1, name: BEHEMOTH.title })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(14, 12, 18)');
  expect(await page.evaluate(() => document.fonts.check('1em "Bebas Neue"'))).toBe(true);

  const base = new URL(baseURL!).pathname;
  await expect(page.getByRole('link', { name: 'All reviews' })).toHaveAttribute('href', base);
});

test('the index links to reviews under the configured base path', async ({ page, baseURL }) => {
  await page.goto('./');
  const base = new URL(baseURL!).pathname;
  await expect(page.locator('.card').first()).toHaveAttribute('href', new RegExp(`^${base}reviews/[a-z0-9-]+/$`));
});
