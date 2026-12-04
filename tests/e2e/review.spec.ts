import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { DRAFT, THE_THING_TEXT, review } from './helpers';

test('a direct link loads the review in a fresh session', async ({ browser, baseURL }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const response = await page.goto(new URL(review('the-thing-1982'), baseURL).href);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'The Thing' })).toBeVisible();
  await context.close();
});

test('shows the review details and a link back to the index', async ({ page }) => {
  await page.goto(review('the-thing-1982'));
  await expect(page.locator('.review__meta')).toContainText('1982');
  await expect(page.locator('.review__meta time')).toHaveText('Nov 28, 2026');
  await expect(page.locator('.review__short')).toHaveText('Paranoia, frozen solid, and still terrifying.');
  await expect(page.locator('#review-text .sr-only')).toHaveText(THE_THING_TEXT);
  await expect(page.getByRole('link', { name: 'All reviews' })).toHaveAttribute('href', '/QuickCritic/');
});

test('provides link preview metadata', async ({ page }) => {
  await page.goto(review('the-thing-1982'));
  const meta = (selector: string) => page.locator(selector).getAttribute('content');
  await expect(page).toHaveTitle('The Thing (1982) — QuickCritic');
  expect(await meta('meta[property="og:title"]')).toContain('The Thing');
  expect(await meta('meta[property="og:description"]')).toBe(THE_THING_TEXT);
  expect(await meta('meta[name="description"]')).toBe(THE_THING_TEXT);
  expect(await meta('meta[property="og:url"]')).toBe('https://skillsrhodes.github.io/QuickCritic/reviews/the-thing-1982/');
  expect(await meta('meta[name="twitter:card"]')).toBe('summary');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://skillsrhodes.github.io/QuickCritic/reviews/the-thing-1982/',
  );
});

test.describe('share control', () => {
  test('copies the direct link when native sharing is unavailable', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    });
    await page.goto(review('the-thing-1982'));
    await page.getByRole('button', { name: 'Share' }).click();
    await expect(page.getByRole('status')).toHaveText('Link copied!');
    await expect(page.getByRole('status')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  });

  test('opens the native share sheet with the title and link when available', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'share', {
        configurable: true,
        value: async (data: ShareData) => {
          (window as unknown as { shared: ShareData }).shared = data;
        },
      });
    });
    await page.goto(review('the-thing-1982'));
    await page.getByRole('button', { name: 'Share' }).click();
    const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
    expect(await shared.jsonValue()).toEqual({ title: 'The Thing (1982)', url: page.url() });
  });
});

test.describe('not-found page', () => {
  test('is built as a standalone 404.html', () => {
    expect(existsSync('dist-e2e/404.html')).toBe(true);
  });

  test('is shown for an unknown review with a link to the index', async ({ page }) => {
    const response = await page.goto(review('does-not-exist'));
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'This reel is missing' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to all reviews' })).toHaveAttribute('href', '/QuickCritic/');
  });

  test('is shown for a draft review', async ({ page }) => {
    const response = await page.goto(review(DRAFT));
    expect(response?.status()).toBe(404);
  });
});
