import { expect, test } from '@playwright/test';
import { BEHEMOTH, DRAFT, HUNGER_GAMES, PUBLISHED, review, VICTORIAN } from './helpers';

test('lists published reviews newest first', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('.grid .card');
  await expect(cards).toHaveCount(PUBLISHED.length);

  const hrefs = await cards.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(hrefs).toEqual(PUBLISHED.map((slug) => `/QuickCritic/${review(slug)}`));

  const dates = await page.locator('.grid time').evaluateAll((els) => els.map((el) => el.getAttribute('datetime')!));
  expect(dates).toEqual(dates.toSorted().reverse());
});

test('shows title, year, date, and short take on each entry', async ({ page }) => {
  await page.goto('./');
  const card = page.locator('.card', { hasText: BEHEMOTH.title });
  await expect(card.getByRole('heading', { name: BEHEMOTH.title })).toBeVisible();
  await expect(card).toContainText(BEHEMOTH.year);
  await expect(card.locator('time')).toHaveText(BEHEMOTH.posted);
  await expect(card.locator('.card__short')).toHaveText(BEHEMOTH.short);
  await expect(card).toContainText('Read the longer take');
});

test('shows a short take on every entry', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.card .card__short')).toHaveCount(PUBLISHED.length);
});

test('shows the tagline', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.tagline')).toHaveText('Small Takes on the Big Screen');
});

test('leaves drafts off the index', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator(`a[href$="${review(DRAFT)}"]`)).toHaveCount(0);
});

test('selecting an entry opens that review', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  const card = page.locator('.card', { hasText: VICTORIAN.title });
  await card.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  await card.click();
  await expect(page).toHaveURL(/\/QuickCritic\/reviews\/victorian-psycho-2026\/$/);
  await expect(page.getByRole('heading', { level: 1, name: VICTORIAN.title })).toBeVisible();
  expect(errors).toEqual([]);
});

test('index entries animate in with a staggered delay', async ({ page }) => {
  await page.goto('./');
  const delays = await page.locator('.card').evaluateAll((els) =>
    els.map((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, delay: parseFloat(style.animationDelay) };
    }),
  );
  expect(new Set(delays.map((d) => d.name))).toEqual(new Set(['qc-card-in']));
  for (let k = 1; k < delays.length; k++) expect(delays[k]!.delay).toBeGreaterThan(delays[k - 1]!.delay);
});

test('index entries do not move when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const styles = await page.locator('.card').evaluateAll((els) =>
    els.map((el) => ({ name: getComputedStyle(el).animationName, transform: getComputedStyle(el).transform })),
  );
  for (const style of styles) expect(style).toEqual({ name: 'qc-fade-in', transform: 'none' });
});

test('index card titles share a view-transition name with their review page', async ({ page }) => {
  await page.goto('./');
  const fromIndex = await page
    .locator('.card', { hasText: HUNGER_GAMES.title })
    .locator('h2')
    .evaluate((el) => getComputedStyle(el).viewTransitionName);
  await page.goto(review(HUNGER_GAMES.slug));
  const onReview = await page.locator('h1').evaluate((el) => getComputedStyle(el).viewTransitionName);
  expect(fromIndex).toBe('title-hunger-games-sunrise');
  expect(onReview).toBe(fromIndex);
});
