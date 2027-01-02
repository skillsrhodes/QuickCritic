import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parsePosts } from '../../src/lib/reel/posts';

describe('instagram posts record', () => {
  it('holds only media ids and post times, with no secrets', () => {
    const raw = readFileSync('src/content/instagram-posts.json', 'utf8');
    const posts = parsePosts(raw);
    for (const post of Object.values(posts.posts)) {
      expect(post).toEqual({ mediaId: expect.stringMatching(/^\d+$/), postedAt: expect.any(String) });
    }
    expect(raw.toLowerCase()).not.toContain('token');
    expect(raw.toLowerCase()).not.toContain('secret');
  });
});
