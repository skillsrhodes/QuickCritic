import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parsePosts } from '../../src/lib/reel/posts';

describe('instagram posts record', () => {
  it('ships empty, with no secrets and no media ids', () => {
    const raw = readFileSync('src/content/instagram-posts.json', 'utf8');
    const posts = parsePosts(raw);
    expect(posts.posts).toEqual({});
    expect(raw.toLowerCase()).not.toContain('token');
    expect(raw.toLowerCase()).not.toContain('secret');
    expect(raw).not.toContain('mediaId');
  });
});
