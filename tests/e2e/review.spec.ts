import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { BEHEMOTH, DRAFT, review } from './helpers';

test('a direct link loads the review in a fresh session', async ({ browser, baseURL }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const response = await page.goto(new URL(review(BEHEMOTH.slug), baseURL).href);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: BEHEMOTH.title })).toBeVisible();
  await context.close();
});

test('shows the review details and a link back to the index', async ({ page }) => {
  await page.goto(review(BEHEMOTH.slug));
  await expect(page.locator('.review__meta')).toContainText(BEHEMOTH.year);
  await expect(page.locator('.review__meta time')).toHaveText(BEHEMOTH.posted);
  await expect(page.locator('.review__short')).toHaveText(BEHEMOTH.short);
  await expect(page.locator('#review-text .sr-only')).toHaveText(BEHEMOTH.text);
  await expect(page.getByRole('link', { name: 'All reviews' })).toHaveAttribute('href', '/QuickCritic/');
});

test('provides link preview metadata', async ({ page }) => {
  await page.goto(review(BEHEMOTH.slug));
  const meta = (selector: string) => page.locator(selector).getAttribute('content');
  await expect(page).toHaveTitle('Behemoth (2026) — QuickCritic');
  expect(await meta('meta[property="og:title"]')).toContain(BEHEMOTH.title);
  expect(await meta('meta[property="og:description"]')).toBe(BEHEMOTH.text);
  expect(await meta('meta[name="description"]')).toBe(BEHEMOTH.text);
  expect(await meta('meta[property="og:url"]')).toBe('https://skillsrhodes.github.io/QuickCritic/reviews/behemoth/');
  expect(await meta('meta[name="twitter:card"]')).toBe('summary');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://skillsrhodes.github.io/QuickCritic/reviews/behemoth/',
  );
});

test.describe('share control', () => {
  test('copies the direct link when native sharing is unavailable', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    });
    await page.goto(review(BEHEMOTH.slug));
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
    await page.goto(review(BEHEMOTH.slug));
    await page.getByRole('button', { name: 'Share' }).click();
    const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
    expect(await shared.jsonValue()).toEqual({ title: 'Behemoth (2026)', url: page.url() });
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
