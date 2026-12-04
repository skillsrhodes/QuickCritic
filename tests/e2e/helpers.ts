import type { Page } from '@playwright/test';

/** Published reviews, newest first, matching the index order. */
export const PUBLISHED = ['behemoth', 'hunger-games-sunrise', 'victorian-psycho-2026'] as const;

export const DRAFT = 'new-review';

export const BEHEMOTH = {
  slug: 'behemoth',
  title: 'Behemoth',
  year: '2026',
  posted: 'Dec 3, 2026',
  short: "My God, it's full of stars!",
  text: 'A beautifully constructed, acted, and directed life lived in light and sound.',
} as const;

export const HUNGER_GAMES = {
  slug: 'hunger-games-sunrise',
  title: 'Hunger Games Sunrise on the Reaping',
} as const;

export const VICTORIAN = {
  slug: 'victorian-psycho-2026',
  title: 'Victorian Psycho',
  effect: 'scatter',
  animation: 'qc-reveal-scatter',
  text: 'It could have been good, but that would have required a much better script',
} as const;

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
