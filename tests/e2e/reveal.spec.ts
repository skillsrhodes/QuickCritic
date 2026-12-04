import { expect, test } from '@playwright/test';
import {
  THE_THING_TEXT,
  hiddenUnits,
  review,
  revealDuration,
  revealFinished,
  runningRevealAnimations,
} from './helpers';

test('renders a readable copy and an aria-hidden animated copy', async ({ page }) => {
  await page.goto(review('the-thing-1982'));
  await expect(page.locator('#review-text .sr-only p')).toHaveText(THE_THING_TEXT);
  const animated = page.locator('#review-text .reveal__anim');
  await expect(animated).toHaveAttribute('aria-hidden', 'true');
  expect((await animated.textContent())?.replace(/\s+/g, ' ').trim()).toBe(THE_THING_TEXT);
});

test('uses the effect the review names', async ({ page }) => {
  await page.goto(review('before-sunrise-1995'));
  await expect(page.locator('#review-text')).toHaveAttribute('data-effect', 'typewriter');
});

test('plays the reveal on load and leaves the text fully visible within 3 seconds', async ({ page }) => {
  await page.goto(review('the-thing-1982'));
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  expect(await revealDuration(page)).toBeLessThan(3000);
  await revealFinished(page);
  expect(await hiddenUnits(page)).toBe(0);
  expect((await runningRevealAnimations(page)).names).toEqual([]);
});

test('starts the reveal only when off-screen text scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 260 });
  await page.goto(review('before-sunrise-1995'));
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
  await page.goto(review('arrival-2016'));
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  await revealFinished(page);
  expect((await runningRevealAnimations(page)).names).toEqual([]);

  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
  expect((await runningRevealAnimations(page)).names).toEqual(['qc-reveal-blur-focus']);
});

test.describe('accessibility', () => {
  test('shows the full text with JavaScript disabled', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL(review('the-thing-1982'), baseURL).href);
    await expect(page.locator('#review-text .reveal__anim')).toBeVisible();
    expect(await hiddenUnits(page)).toBe(0);
    await context.close();
  });

  test('exposes the review to assistive technology as whole sentences', async ({ page }) => {
    await page.goto(review('the-thing-1982'));
    const snapshot = await page.locator('#review-text').ariaSnapshot();
    expect(snapshot).toContain('Paranoia, frozen solid.');
    expect(snapshot).not.toMatch(/text: P\s*$/m);
    expect(snapshot.match(/paragraph/g)).toHaveLength(1);
  });

  test('replaces movement with a brief fade when reduced motion is requested', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(review('the-thing-1982'));
    await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
    const running = await runningRevealAnimations(page);
    expect(running.moves).toBe(false);
    expect(running.names.every((name) => name === 'qc-reveal-reduced')).toBe(true);
    await page.waitForTimeout(400);
    expect(await hiddenUnits(page)).toBe(0);
  });
});
