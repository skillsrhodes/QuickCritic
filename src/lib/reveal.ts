import { EFFECTS, revealTiming, seededRandom, type EffectName, type RevealTiming, type RevealUnit } from './effects';
import { toGraphemes } from './text';

export interface RevealLetter {
  ch: string;
  i: number;
  /** Scatter start offset in em. */
  x?: number;
  /** Scatter start offset in em. */
  y?: number;
  /** Scatter start rotation in degrees. */
  r?: number;
}

export interface RevealWord {
  text: string;
  i?: number;
  letters?: RevealLetter[];
}

export interface RevealParagraph {
  text: string;
  i?: number;
  words: RevealWord[];
}

export interface RevealModel {
  effect: EffectName;
  unit: RevealUnit;
  unitCount: number;
  timing: RevealTiming;
  paragraphs: RevealParagraph[];
}

const round = (value: number, places = 1) => Math.round(value * 10 ** places) / 10 ** places;

function shuffledIndices(count: number, random: () => number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/**
 * Splits review paragraphs into the units an effect animates and assigns each unit its
 * stagger index (and, for scatter, its start offset). Randomness is seeded from `seed`
 * so a review looks the same on every build.
 */
export function buildReveal(paragraphs: string[], effect: EffectName, seed: string): RevealModel {
  const { unit } = EFFECTS[effect];
  const random = seededRandom(`${seed}:${effect}`);
  let next = 0;

  const model: RevealParagraph[] = paragraphs.map((text) => {
    const words = text.split(' ').filter(Boolean);
    if (unit === 'block') return { text, i: next++, words: words.map((w) => ({ text: w })) };
    if (unit === 'word') return { text, words: words.map((w) => ({ text: w, i: next++ })) };
    return {
      text,
      words: words.map((w) => ({ text: w, letters: toGraphemes(w).map((ch) => ({ ch, i: next++ })) })),
    };
  });

  const letters = model.flatMap((p) => p.words.flatMap((w) => w.letters ?? []));
  if (effect === 'dissolve') {
    const order = shuffledIndices(letters.length, random);
    letters.forEach((letter, k) => (letter.i = order[k]!));
  }
  if (effect === 'scatter') {
    for (const letter of letters) {
      letter.x = round((random() * 2 - 1) * 6);
      letter.y = round((random() * 2 - 1) * 4);
      letter.r = Math.round((random() * 2 - 1) * 200);
    }
  }

  return { effect, unit, unitCount: next, timing: revealTiming(effect, next), paragraphs: model };
}
