import { afterEach, describe, expect, it, vi } from 'vitest';
import { EFFECTS, defaultEffect } from '../../src/lib/effects';
import { buildReveal } from '../../src/lib/reveal';
import { absoluteReviewUrl, buildTimeline, entranceMs } from '../../src/lib/reel/timeline';

const site = 'https://reviews.example.com';
const base = '/';

function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

describe('reel timeline', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('links to quick-critic.com unless the environment says otherwise', () => {
    vi.stubEnv('SITE_URL', undefined);
    vi.stubEnv('BASE_PATH', undefined);
    expect(absoluteReviewUrl('elsinore-2026')).toBe('https://quick-critic.com/reviews/elsinore-2026/');
  });

  it('orders a titled review as title, short take, longer take, then the closing card', () => {
    const timeline = buildTimeline(
      {
        slug: 'the-thing-1982',
        title: 'The Thing',
        year: 1982,
        short: 'Paranoia frozen solid',
        text: 'Carpenter turns the station into a pressure cooker. Nobody leaves clean.',
        effect: 'fade',
      },
      { site, base },
    );

    expect(timeline.scenes.map((scene) => scene.kind)).toEqual(['title', 'short', 'long', 'close']);
    expect(timeline.scenes[0]?.text).toBe('The Thing (1982)');
    expect(timeline.scenes.at(-1)?.text).toContain('QuickCritic');
    expect(timeline.scenes.at(-1)?.text).toContain('https://reviews.example.com/reviews/the-thing-1982/');
  });

  it('omits the year when the review has none', () => {
    const timeline = buildTimeline(
      {
        slug: 'no-year',
        title: 'Elsinore',
        short: 'Hopes too high',
        text: 'The cast outshines the plot.',
        effect: 'fade',
      },
      { site, base },
    );

    expect(timeline.scenes[0]?.text).toBe('Elsinore');
    expect(timeline.scenes[0]?.text).not.toMatch(/\(\d{4}\)/);
    expect(timeline.scenes.map((scene) => scene.kind)).toEqual(['title', 'short', 'long', 'close']);
  });

  it('shows every word of a 1000-character longer take on one card', () => {
    const words: string[] = [];
    let length = 0;
    let index = 0;
    while (length < 1000) {
      const word = `w${index}`;
      const next = length + (words.length ? 1 : 0) + word.length;
      if (next > 1000) {
        const remain = 1000 - length;
        const last = words.at(-1);
        if (last && remain < 2) words[words.length - 1] = last + 'z'.repeat(remain);
        else if (remain > 1) words.push('z'.repeat(remain - 1));
        break;
      }
      words.push(word);
      length = next;
      index += 1;
    }
    const text = words.join(' ');
    expect(text).toHaveLength(1000);

    const timeline = buildTimeline(
      { slug: 'long-take', title: 'Long', short: 'Still short', text, effect: 'fade' },
      { site, base },
    );
    const cards = timeline.scenes.filter((scene) => scene.kind === 'long');
    expect(cards).toHaveLength(1);
    expect(wordsOf(cards[0]!.text)).toEqual(words);
  });

  it('uses a named effect and holds a 12-word longer take for 0.34 seconds per word', () => {
    const text = 'one two three four five six seven eight nine ten eleven twelve';
    const timeline = buildTimeline(
      { slug: 'typed', title: 'Typed', short: 'A short line', text, effect: 'typewriter' },
      { site, base },
    );

    expect(timeline.effect).toBe('typewriter');
    const card = timeline.scenes.find((scene) => scene.kind === 'long');
    expect(card?.holdMs).toBe(4080);
    expect(card?.effect).toBe('typewriter');

  });

  it('plays the short take at full stagger and brings the longer take in within 3 seconds', () => {
    const timeline = buildTimeline(
      { slug: 'typed', title: 'Typed', short: 'A short line', text: 'word '.repeat(200).trim(), effect: 'typewriter' },
      { site, base },
    );
    const units = buildReveal(['A short line'], 'typewriter', 'typed').unitCount;
    const { duration, maxStagger } = EFFECTS.typewriter;
    expect(entranceMs('typewriter', units)).toBe(duration + maxStagger * (units - 1));
    expect(timeline.scenes.find((scene) => scene.kind === 'short')?.entranceMs).toBe(entranceMs('typewriter', units));
    expect(timeline.scenes.find((scene) => scene.kind === 'long')?.entranceMs).toBeLessThanOrEqual(3000);
  });

  it('holds the short take for at least 2 seconds', () => {
    const timeline = buildTimeline(
      { slug: 'hold', title: 'Hold', short: 'Hi', text: 'Done.', effect: 'fade' },
      { site, base },
    );
    const short = timeline.scenes.find((scene) => scene.kind === 'short');
    expect(short?.holdMs).toBeGreaterThanOrEqual(2000);
  });

  it('assigns the slug default when no effect is named', () => {
    const timeline = buildTimeline(
      { slug: 'default-reel', title: 'Default', short: 'No effect here', text: 'Plain words follow.' },
      { site, base },
    );
    expect(timeline.effect).toBe(defaultEffect('default-reel'));
    expect(timeline.scenes.find((scene) => scene.kind === 'short')?.effect).toBe(defaultEffect('default-reel'));
  });

  it('builds the same duration and scene order twice', () => {
    const review = {
      slug: 'stable',
      title: 'Stable',
      year: 1979,
      short: 'Same words twice',
      text: 'First sentence stays. Second sentence stays too.',
      effect: 'scatter' as const,
    };
    const first = buildTimeline(review, { site, base });
    const second = buildTimeline(review, { site, base });
    expect(second.durationMs).toBe(first.durationMs);
    expect(second.scenes.map((scene) => [scene.kind, scene.text, scene.durationMs])).toEqual(
      first.scenes.map((scene) => [scene.kind, scene.text, scene.durationMs]),
    );
  });
});
