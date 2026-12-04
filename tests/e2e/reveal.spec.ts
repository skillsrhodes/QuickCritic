import { expect, test } from '@playwright/test';
import {
  BEHEMOTH,
  HUNGER_GAMES,
  hiddenUnits,
  review,
  revealDuration,
  revealFinished,
  runningRevealAnimations,
  VICTORIAN,
} from './helpers';

test('renders a readable copy and an aria-hidden animated copy', async ({ page }) => {
  await page.goto(review(BEHEMOTH.slug));
  await expect(page.locator('#review-text .sr-only p')).toHaveText(BEHEMOTH.text);
  const animated = page.locator('#review-text .reveal__anim');
  await expect(animated).toHaveAttribute('aria-hidden', 'true');
  expect((await animated.textContent())?.replace(/\s+/g, ' ').trim()).toBe(BEHEMOTH.text);
});

test('uses the effect the review names', async ({ page }) => {
  await page.goto(review(VICTORIAN.slug));
  await expect(page.locator('#review-text')).toHaveAttribute('data-effect', VICTORIAN.effect);
});

test('plays the reveal on load and leaves the text fully visible within 3 seconds', async ({ page }) => {
  await page.goto(review(BEHEMOTH.slug));
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  expect(await revealDuration(page)).toBeLessThan(3000);
  await revealFinished(page);
  expect(await hiddenUnits(page)).toBe(0);
  expect((await runningRevealAnimations(page)).names).toEqual([]);
});

test('starts the reveal only when off-screen text scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 260 });
  await page.goto(review(HUNGER_GAMES.slug));
  const reveal = page.locator('#review-text');
  const top = await reveal.evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(260);

  await page.waitForTimeout(600);
  await expect(reveal).not.toHaveClass(/is-revealing/);
  expect(await hiddenUnits(page)).toBeGreaterThan(0);

  await reveal.scrollIntoViewIfNeeded();
  await expect(reveal).toHaveClass(/is-revealing/);
});

test('replay restarts the reveal', async ({ page }) => {
  await page.goto(review(VICTORIAN.slug));
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  await revealFinished(page);
  expect((await runningRevealAnimations(page)).names).toEqual([]);

  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  expect((await runningRevealAnimations(page)).names).toEqual([VICTORIAN.animation]);
});

test.describe('accessibility', () => {
  test('shows the full text with JavaScript disabled', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL(review(BEHEMOTH.slug), baseURL).href);
    await expect(page.locator('#review-text .reveal__anim')).toBeVisible();
    expect(await hiddenUnits(page)).toBe(0);
    await context.close();
  });

  test('exposes the review to assistive technology as whole sentences', async ({ page }) => {
    await page.goto(review(BEHEMOTH.slug));
    const snapshot = await page.locator('#review-text').ariaSnapshot();
    expect(snapshot).toContain(BEHEMOTH.text);
    expect(snapshot).not.toMatch(/text: A\s*$/m);
    expect(snapshot.match(/paragraph/g)).toHaveLength(1);
  });

  test('replaces movement with a brief fade when reduced motion is requested', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(review(BEHEMOTH.slug));
    await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
    const running = await runningRevealAnimations(page);
    expect(running.moves).toBe(false);
    expect(running.names.every((name) => name === 'qc-reveal-reduced')).toBe(true);
    await page.waitForTimeout(400);
    expect(await hiddenUnits(page)).toBe(0);
  });
});
