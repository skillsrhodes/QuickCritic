import { expect, test } from '@playwright/test';
import { horizontalOverflow, review } from './helpers';

const PAGES = [
  ['index', './'],
  ['review', review('before-sunrise-1995')],
  ['not-found', review('does-not-exist')],
] as const;

for (const width of [320, 768, 1440]) {
  test.describe(`at ${width}px wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const [name, path] of PAGES) {
      test(`the ${name} page has no horizontal scrolling`, async ({ page }) => {
        await page.goto(path);
        expect(await horizontalOverflow(page)).toBe(0);
        await page.waitForTimeout(3000);
        expect(await horizontalOverflow(page)).toBe(0);
      });

      test(`controls on the ${name} page are at least 44×44px`, async ({ page }) => {
        await page.goto(path);
        await page.waitForTimeout(1500);
        const small = await page.locator('a, button').evaluateAll((els) =>
          els
            .map((el) => ({ label: el.textContent?.trim() ?? '', box: el.getBoundingClientRect() }))
            .filter(({ box }) => box.width < 44 || box.height < 44)
            .map(({ label, box }) => `${label} (${Math.round(box.width)}×${Math.round(box.height)})`),
        );
        expect(small).toEqual([]);
      });
    }
  });
}

test('review text keeps a comfortable line length on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(review('before-sunrise-1995'));
  const { width, fontSize } = await page
    .locator('#review-text')
    .evaluate((el) => ({ width: el.getBoundingClientRect().width, fontSize: parseFloat(getComputedStyle(el).fontSize) }));
  expect(width / fontSize).toBeLessThan(45);
});

test('type scales fluidly between phone and desktop', async ({ page }) => {
  const headingSize = async (width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    return page.locator('.marquee h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  };
  expect(await headingSize(1440)).toBeGreaterThan((await headingSize(320)) * 1.5);
});

test('every focusable control shows a visible focus indicator', async ({ page }) => {
  await page.goto(review('the-thing-1982'));
  const outlines: string[] = [];
  for (let k = 0; k < 5; k++) {
    await page.keyboard.press('Tab');
    outlines.push(
      await page.evaluate(() => {
        const el = document.activeElement!;
        const style = getComputedStyle(el);
        return `${el.textContent?.trim()}: ${style.outlineStyle} ${style.outlineWidth}`;
      }),
    );
  }
  for (const outline of outlines) expect(outline).toMatch(/: solid 3px$/);
});
