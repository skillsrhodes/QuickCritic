import { buildReveal } from '../reveal';
import { EFFECTS, defaultEffect, revealTiming, type EffectName } from '../effects';

export const REEL_FPS = 30;
const TITLE_MS = 2500;
const CLOSE_MS = 2500;
const SHORT_HOLD_MIN_MS = 2000;
const SHORT_MS_PER_WORD = 400;
const LONG_MS_PER_WORD = 340;

export interface ReelReviewInput {
  slug: string;
  title: string;
  year?: number;
  short: string;
  text: string;
  effect?: EffectName;
}

export type ReelSceneKind = 'title' | 'short' | 'long' | 'close';

export interface ReelScene {
  id: string;
  kind: ReelSceneKind;
  /** Words shown on this card. */
  text: string;
  effect?: EffectName;
  /** Entrance length before the hold, in milliseconds. */
  entranceMs: number;
  /** How long the finished card stays up, in milliseconds. */
  holdMs: number;
  entranceFrames: number;
  holdFrames: number;
  durationMs: number;
}

export interface ReelTimeline {
  effect: EffectName;
  permalink: string;
  scenes: ReelScene[];
  durationMs: number;
}

export function absoluteReviewUrl(slug: string, site?: string, base?: string): string {
  const origin = (site ?? process.env.SITE_URL ?? 'https://quick-critic.com').replace(/\/$/, '');
  const prefix = base ?? process.env.BASE_PATH ?? '/';
  const normalized = prefix.endsWith('/') ? prefix : `${prefix}/`;
  return `${origin}${normalized}reviews/${slug}/`;
}

/** Paragraphs of a take, which are joined by blank lines in `Review.text`. */
export function takeParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function msToFrames(ms: number): number {
  return Math.ceil((ms * REEL_FPS) / 1000 - 1e-6);
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Entrance length using the effect's own duration and stagger, with no page-reveal cap. */
export function entranceMs(effect: EffectName, unitCount: number): number {
  const { duration, maxStagger } = EFFECTS[effect];
  if (unitCount <= 1) return duration;
  return duration + maxStagger * (unitCount - 1);
}

function scene(
  id: string,
  kind: ReelSceneKind,
  text: string,
  effect: EffectName | undefined,
  entrance: number,
  hold: number,
): ReelScene {
  const entranceFrames = entrance > 0 ? msToFrames(entrance) : 0;
  const holdFrames = msToFrames(hold);
  return {
    id,
    kind,
    text,
    effect,
    entranceMs: entrance,
    holdMs: hold,
    entranceFrames,
    holdFrames,
    durationMs: ((entranceFrames + holdFrames) * 1000) / REEL_FPS,
  };
}

export function buildTimeline(
  review: ReelReviewInput,
  options?: { site?: string; base?: string },
): ReelTimeline {
  const effect = review.effect ?? defaultEffect(review.slug);
  const permalink = absoluteReviewUrl(review.slug, options?.site, options?.base);
  const scenes: ReelScene[] = [];

  const title = review.year ? `${review.title} (${review.year})` : review.title;
  scenes.push(scene('title', 'title', title, undefined, 0, TITLE_MS));

  const shortUnits = buildReveal([review.short], effect, review.slug).unitCount;
  scenes.push(
    scene('short', 'short', review.short, effect, entranceMs(effect, shortUnits), Math.max(SHORT_HOLD_MIN_MS, wordCount(review.short) * SHORT_MS_PER_WORD)),
  );

  // The whole longer take shares one card, so its entrance keeps the site's 3-second limit:
  // typed at full stagger, a 1000-character review would take most of a minute to appear.
  const longUnits = buildReveal(takeParagraphs(review.text), effect, review.slug).unitCount;
  scenes.push(
    scene('long', 'long', review.text, effect, revealTiming(effect, longUnits).total, wordCount(review.text) * LONG_MS_PER_WORD),
  );

  scenes.push(scene('close', 'close', `QuickCritic\n${permalink}`, undefined, 0, CLOSE_MS));

  return {
    effect,
    permalink,
    scenes,
    durationMs: scenes.reduce((sum, item) => sum + item.durationMs, 0),
  };
}
