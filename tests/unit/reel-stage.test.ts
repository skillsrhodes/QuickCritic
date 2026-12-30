import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { describe, expect, it } from 'vitest';
import { EFFECT_NAMES } from '../../src/lib/effects';
import { revealMarkup } from '../../src/lib/reel/markup';

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('reel stage', () => {
  it('lives outside the pages and is absent from the published build', () => {
    const html = readFileSync('src/reel/stage.html', 'utf8');
    const css = readFileSync('src/reel/stage.css', 'utf8');
    expect(html).not.toContain('reveal-reduced-motion');
    expect(css).toContain('#0e0c12');
    expect(css).toContain('#f6f0e6');
    expect(css).toContain('#ffc65c');
    expect(css).toContain('#ff6b95');
    expect(css).toContain('#5ad8cb');
    expect(css).toContain('Bebas Neue');
    expect(css).toContain('Libre Baskerville');
    expect(html.includes('src/pages') || html.includes('src\\pages')).toBe(false);

    execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
      stdio: 'pipe',
      timeout: 180_000,
    });
    const published = walk('dist');
    expect(published.some((file) => file.endsWith('stage.html'))).toBe(false);
    expect(published.some((file) => file.endsWith('.mp4'))).toBe(false);
  }, 180_000);

  it('shows the lit title, logo, and tagline on the title card only, clear of a long title', async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.goto(pathToFileURL(resolve('src/reel/stage.html')).href);
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
      const show = (kind: string, text: string) =>
        page.evaluate((card) => {
          (window as unknown as { renderScene: (value: unknown) => void }).renderScene(card);
        }, { kind, text });

      await show('title', 'The Only Living Pickpocket in New York and Friends (2026)');
      const splash = page.locator('.splash');
      expect(await splash.locator('.logo').textContent()).toBe('QuickCritic');
      expect(await splash.locator('.tagline').textContent()).toBe('Small Takes on the Big Screen');
      const marquee = page.locator('.marquee');
      expect(await marquee.textContent()).toBe('The Only Living Pickpocket in New York and Friends');
      const sign = (await marquee.boundingBox())!;
      expect(sign.x).toBeGreaterThanOrEqual(88);
      expect(sign.x + sign.width).toBeLessThanOrEqual(992);
      const title = (await page.locator('.title').boundingBox())!;
      const bottom = (await splash.boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(300);
      expect(bottom.y).toBeGreaterThan(title.y + title.height);
      expect(bottom.y + bottom.height).toBeLessThanOrEqual(1620);

      await show('close', 'QuickCritic\nhttps://quick-critic.com/reviews/x/');
      expect(await marquee.isVisible()).toBe(false);
      expect(await splash.isVisible()).toBe(false);
    } finally {
      await browser.close();
    }
  }, 60_000);

  it('fits a 1000-character longer take on one card for every effect', async () => {
    const half = 'Wandering melodrama overwhelms everything. '.repeat(12).slice(0, 500).trim();
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.goto(pathToFileURL(resolve('src/reel/stage.html')).href);
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
      for (const effect of EFFECT_NAMES) {
        const card = { kind: 'long', text: '', effect, ...revealMarkup([half, half], effect, 'fit', { capped: true }) };
        const box = await page.evaluate((payload) => {
          const render = (window as unknown as { renderScene: (value: unknown) => void }).renderScene;
          render({ ...payload, playheadMs: 3000, entranceMs: 3000 });
          const reveal = document.getElementById('reveal')!;
          const { top, bottom } = reveal.getBoundingClientRect();
          return { top, bottom, overflow: reveal.scrollWidth - reveal.clientWidth };
        }, card);
        expect(box.top, effect).toBeGreaterThanOrEqual(300);
        expect(box.bottom, effect).toBeLessThanOrEqual(1620);
        expect(box.overflow, effect).toBeLessThanOrEqual(0);
      }
    } finally {
      await browser.close();
    }
  }, 60_000);
});
