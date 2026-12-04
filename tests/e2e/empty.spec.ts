import { expect, test } from '@playwright/test';

test('shows a coming-soon message when there are no reviews', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Reviews are coming soon')).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(0);
});
