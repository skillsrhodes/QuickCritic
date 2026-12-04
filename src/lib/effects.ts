export type RevealUnit = 'letter' | 'word' | 'block';

export interface EffectSpec {
  /** What each animated piece of text is: a letter, a word, or a whole paragraph. */
  unit: RevealUnit;
  /** How long one unit's own animation runs, in milliseconds. */
  duration: number;
  /** Longest gap between consecutive units, so short reviews don't drag. */
  maxStagger: number;
}

export const EFFECTS = {
  fade: { unit: 'block', duration: 1100, maxStagger: 450 },
  dissolve: { unit: 'letter', duration: 900, maxStagger: 30 },
  typewriter: { unit: 'letter', duration: 60, maxStagger: 55 },
  'blur-focus': { unit: 'word', duration: 900, maxStagger: 110 },
  scatter: { unit: 'letter', duration: 1000, maxStagger: 28 },
  wave: { unit: 'word', duration: 750, maxStagger: 85 },
} as const satisfies Record<string, EffectSpec>;

export type EffectName = keyof typeof EFFECTS;

export const EFFECT_NAMES = Object.keys(EFFECTS) as [EffectName, ...EffectName[]];

// Append-only: reordering or removing entries changes the default effect of existing reviews.
export const DEFAULT_ROTATION: readonly EffectName[] = [
  'fade',
  'dissolve',
  'typewriter',
  'blur-focus',
  'scatter',
  'wave',
];

/** Every reveal must finish within this many milliseconds. */
export const REVEAL_BUDGET_MS = 3000;
const BUDGET_SAFETY_MS = 200;

export function isEffectName(value: unknown): value is EffectName {
  return typeof value === 'string' && Object.hasOwn(EFFECTS, value);
}

/** 32-bit FNV-1a hash; stable across runs and platforms. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function defaultEffect(slug: string): EffectName {
  return DEFAULT_ROTATION[hashString(slug) % DEFAULT_ROTATION.length]!;
}

/** Deterministic pseudo-random numbers in [0, 1), seeded from a string (mulberry32). */
export function seededRandom(seed: string): () => number {
  let state = hashString(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RevealTiming {
  duration: number;
  stagger: number;
  total: number;
}

export function revealTiming(effect: EffectName, unitCount: number): RevealTiming {
  const { duration, maxStagger } = EFFECTS[effect];
  const available = REVEAL_BUDGET_MS - BUDGET_SAFETY_MS - duration;
  const stagger =
    unitCount > 1 ? Math.floor(Math.min(maxStagger, available / (unitCount - 1)) * 100) / 100 : 0;
  const total = Math.round((duration + stagger * Math.max(0, unitCount - 1)) * 100) / 100;
  return { duration, stagger, total };
}
