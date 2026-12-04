import type { Page } from '@playwright/test';

export const PUBLISHED = [
  'mad-max-fury-road-2015',
  'the-thing-1982',
  'before-sunrise-1995',
  'in-the-mood-for-love-2000',
  'arrival-2016',
];
export const DRAFT = 'parasite-2019';
export const THE_THING_TEXT =
  'Paranoia, frozen solid. Carpenter turns a research station into a pressure cooker where nobody can trust the face across the table — and the practical effects still crawl under your skin forty years later.';

export const review = (slug: string) => `reviews/${slug}/`;

/** Horizontal overflow of the page in CSS pixels; 0 means no sideways scrolling. */
export function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Number of animated reveal units that are not fully visible right now. */
export function hiddenUnits(page: Page): Promise<number> {
  return page.evaluate(
    () => [...document.querySelectorAll('.reveal__anim .u')].filter((u) => getComputedStyle(u).opacity !== '1').length,
  );
}

/**
 * Milliseconds from the start of the reveal until its last unit finishes animating, read from the
 * browser's own animation timing so it doesn't depend on how busy the machine is.
 */
export function revealDuration(page: Page): Promise<number> {
  return page.evaluate(() => {
    const ends = document
      .getAnimations()
      .filter((a): a is CSSAnimation => 'animationName' in a && a.animationName.startsWith('qc-reveal'))
      .map((a) => Number(a.effect!.getComputedTiming().endTime));
    return Math.max(...ends);
  });
}

/** Resolves once every reveal animation on the page has finished. */
export function revealFinished(page: Page): Promise<void> {
  return page.evaluate(async () => {
    await Promise.all(
      document
        .getAnimations()
        .filter((a): a is CSSAnimation => 'animationName' in a && a.animationName.startsWith('qc-reveal'))
        .map((a) => a.finished),
    );
  });
}

/** Names of reveal animations currently running and whether any of them move units. */
export function runningRevealAnimations(page: Page): Promise<{ names: string[]; moves: boolean }> {
  return page.evaluate(() => {
    const animations = document
      .getAnimations()
      .filter((a): a is CSSAnimation => 'animationName' in a && a.animationName.startsWith('qc-reveal'));
    const moves = animations.some((a) =>
      (a.effect as KeyframeEffect).getKeyframes().some((k) => k.transform && k.transform !== 'none'),
    );
    return { names: [...new Set(animations.map((a) => a.animationName))], moves };
  });
}
