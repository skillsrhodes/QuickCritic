import { describe, expect, it } from 'vitest';
import { EFFECTS, EFFECT_NAMES, REVEAL_BUDGET_MS, defaultEffect, revealTiming } from '../../src/lib/effects';
import { buildReveal } from '../../src/lib/reveal';
import { MAX_REVIEW_LENGTH } from '../../src/lib/reviews';

const maxLengthText = 'abcdefghij'.repeat(MAX_REVIEW_LENGTH / 10);

describe('revealTiming', () => {
  it.each(EFFECT_NAMES)('finishes a maximum-length %s reveal within the budget', (effect) => {
    const { unitCount, timing } = buildReveal([maxLengthText], effect, 'slug');
    expect(timing.total).toBeLessThan(REVEAL_BUDGET_MS);
    expect(timing.total).toBe(timing.duration + timing.stagger * (unitCount - 1));
  });

  it('finishes 1000 single-letter units within the budget', () => {
    expect(revealTiming('typewriter', 1000).total).toBeLessThan(REVEAL_BUDGET_MS);
  });

  it('caps the stagger for short reviews', () => {
    expect(revealTiming('wave', 5).stagger).toBe(EFFECTS.wave.maxStagger);
  });

  it('has no stagger for a single unit', () => {
    expect(revealTiming('fade', 1)).toEqual({ duration: EFFECTS.fade.duration, stagger: 0, total: EFFECTS.fade.duration });
  });
});

describe('buildReveal', () => {
  const paragraphs = ['Hello big world.', 'Bye.'];

  it('splits letter effects into letters grouped by word, in order', () => {
    const model = buildReveal(paragraphs, 'typewriter', 'slug');
    expect(model.unit).toBe('letter');
    expect(model.unitCount).toBe(18);
    const first = model.paragraphs[0]!.words[0]!;
    expect(first.text).toBe('Hello');
    expect(first.letters!.map((l) => l.ch).join('')).toBe('Hello');
    expect(first.letters!.map((l) => l.i)).toEqual([0, 1, 2, 3, 4]);
  });

  it('splits word effects into words', () => {
    const model = buildReveal(paragraphs, 'wave', 'slug');
    expect(model.unitCount).toBe(4);
    expect(model.paragraphs[1]!.words).toEqual([{ text: 'Bye.', i: 3 }]);
  });

  it('animates whole paragraphs for block effects', () => {
    const model = buildReveal(paragraphs, 'fade', 'slug');
    expect(model.paragraphs.map((p) => p.i)).toEqual([0, 1]);
  });

  it('keeps emoji and accented letters whole', () => {
    const model = buildReveal(['Café 👍🏽'], 'scatter', 'slug');
    expect(model.paragraphs[0]!.words.map((w) => w.letters!.length)).toEqual([4, 1]);
  });

  it('gives dissolve letters a shuffled order that covers every index once', () => {
    const model = buildReveal([maxLengthText], 'dissolve', 'slug');
    const order = model.paragraphs[0]!.words.flatMap((w) => w.letters!.map((l) => l.i));
    expect(order.toSorted((a, b) => a - b)).toEqual(order.map((_, k) => k));
    expect(order).not.toEqual(order.toSorted((a, b) => a - b));
  });

  it('gives scatter letters start offsets within range', () => {
    const letters = buildReveal(paragraphs, 'scatter', 'slug').paragraphs.flatMap((p) => p.words.flatMap((w) => w.letters!));
    for (const l of letters) {
      expect(Math.abs(l.x!)).toBeLessThanOrEqual(6);
      expect(Math.abs(l.y!)).toBeLessThanOrEqual(4);
      expect(Math.abs(l.r!)).toBeLessThanOrEqual(200);
    }
  });
});

describe('determinism', () => {
  it('always picks the same default effect for a slug', () => {
    const first = defaultEffect('the-thing-1982');
    for (let k = 0; k < 5; k++) expect(defaultEffect('the-thing-1982')).toBe(first);
  });

  it('varies the default effect across slugs', () => {
    const picks = new Set(Array.from({ length: 50 }, (_, k) => defaultEffect(`movie-${k}`)));
    expect(picks.size).toBeGreaterThan(3);
  });

  it.each(['scatter', 'dissolve'] as const)('produces identical %s offsets for the same slug', (effect) => {
    expect(buildReveal(['Same text every build.'], effect, 'heat-1995')).toEqual(
      buildReveal(['Same text every build.'], effect, 'heat-1995'),
    );
  });

  it('produces different scatter offsets for different slugs', () => {
    expect(buildReveal(['Same text.'], 'scatter', 'a')).not.toEqual(buildReveal(['Same text.'], 'scatter', 'b'));
  });
});
