import { expect, test } from '@playwright/test';
import { hiddenUnits, review, revealDuration, revealFinished } from './helpers';

for (const effect of ['fade', 'dissolve', 'typewriter', 'blur-focus', 'scatter', 'wave']) {
  test(`a 1000-character ${effect} review is fully revealed within 3 seconds`, async ({ page }) => {
    await page.goto(review(`stress-${effect}`));
    await expect(page.locator('#review-text')).toHaveClass(/is-revealing/);
    expect(await revealDuration(page)).toBeLessThan(3000);
    await revealFinished(page);
    expect(await hiddenUnits(page)).toBe(0);
  });
}
