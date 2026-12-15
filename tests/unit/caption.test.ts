import { describe, expect, it } from 'vitest';
import { buildCaption } from '../../src/lib/reel/caption';

const permalink = 'https://reviews.example.com/reviews/example/';

describe('Instagram captions', () => {
  it('includes the year when the review has one', () => {
    const result = buildCaption(
      { slug: 'example', title: 'The Thing', year: 1982, short: 'Frozen solid', text: 'Nobody leaves.' },
      permalink,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.caption).toContain('The Thing (1982)');
    expect(result.caption).toContain('Frozen solid');
    expect(result.caption).toContain('Nobody leaves.');
    expect(result.caption).toContain(permalink);
  });

  it('omits the year when the review has none', () => {
    const result = buildCaption(
      { slug: 'example', title: 'Elsinore', short: 'Hopes too high', text: 'The plot thins.' },
      permalink,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.caption.startsWith('Elsinore\n')).toBe(true);
    expect(result.caption).not.toContain('(19');
  });

  it('refuses an over-long title and names the review', () => {
    const result = buildCaption(
      { slug: 'too-big', title: 'A'.repeat(2000), short: 'Still short', text: 'B'.repeat(400) },
      permalink,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toContain('too-big');
  });
});
