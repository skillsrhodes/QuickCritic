import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROTATION,
  EFFECT_NAMES,
  REVEAL_BUDGET_MS,
  defaultEffect,
  isEffectName,
  revealTiming,
  seededRandom,
} from '../../src/lib/effects';

describe('effect catalog', () => {
  it('has at least six unique effect names including the required ones', () => {
    expect(new Set(EFFECT_NAMES).size).toBe(EFFECT_NAMES.length);
    expect(EFFECT_NAMES.length).toBeGreaterThanOrEqual(6);
    expect(EFFECT_NAMES).toEqual(
      expect.arrayContaining(['fade', 'dissolve', 'typewriter', 'blur-focus', 'scatter', 'wave']),
    );
  });

  it('only rotates through effects that exist', () => {
    for (const name of DEFAULT_ROTATION) expect(isEffectName(name)).toBe(true);
  });

  it('rejects names outside the catalog', () => {
    expect(isEffectName('explode')).toBe(false);
    expect(isEffectName('toString')).toBe(false);
  });
});
