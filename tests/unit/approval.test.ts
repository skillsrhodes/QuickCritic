import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Review } from '../../src/lib/reviews';
import { approvalRefusal, runApprove } from '../../src/lib/reel/approve';
import { reviewFingerprint } from '../../src/lib/reel/fingerprint';
import type { PostsFile } from '../../src/lib/reel/posts';

function review(overrides: Partial<Review> = {}): Review {
  return {
    slug: 'older-reel',
    file: 'src/content/reviews/older-reel.md',
    title: 'Older',
    date: new Date('2020-01-01'),
    short: 'Already around',
    effect: 'fade',
    draft: false,
    paragraphs: ['It waited.'],
    text: 'It waited.',
    ...overrides,
  };
}

const empty: PostsFile = { posts: {} };

describe('preview approval', () => {
  it('refuses a missing preview', () => {
    expect(approvalRefusal(review(), { mp4Exists: false, record: null }, empty)).toMatch(/preview/i);
  });

  it('refuses a stale fingerprint', () => {
    const message = approvalRefusal(
      review(),
      { mp4Exists: true, record: { slug: 'older-reel', fingerprint: 'stale' } },
      empty,
    );
    expect(message).toMatch(/new preview/i);
  });

  it('refuses a draft', () => {
    const current = review({ draft: true });
    const message = approvalRefusal(
      current,
      { mp4Exists: true, record: { slug: current.slug, fingerprint: reviewFingerprint(current) } },
      empty,
    );
    expect(message).toMatch(/draft/i);
  });

  it('refuses a review that was already posted', () => {
    const current = review();
    const message = approvalRefusal(
      current,
      { mp4Exists: true, record: { slug: current.slug, fingerprint: reviewFingerprint(current) } },
      { posts: { 'older-reel': { mediaId: '1789', postedAt: '2026-01-01T00:00:00.000Z' } } },
    );
    expect(message).toMatch(/already posted/i);
  });

  it('allows a matching preview of an older review', () => {
    const current = review();
    expect(
      approvalRefusal(
        current,
        { mp4Exists: true, record: { slug: current.slug, fingerprint: reviewFingerprint(current) } },
        empty,
      ),
    ).toBeNull();
  });
});

describe('reel:approve command', () => {
  it('uploads an existing preview through the fake client', async () => {
    const dir = join(tmpdir(), `qc-approve-${Date.now()}`);
    const reviews = join(dir, 'reviews');
    const out = join(dir, 'out');
    mkdirSync(reviews, { recursive: true });
    mkdirSync(out, { recursive: true });
    writeFileSync(
      join(reviews, 'fresh-reel.md'),
      `---\ntitle: Fresh\ndate: 2026-02-02\nshort: Brand new take\n---\nReady to post.\n`,
    );
    const { loadReview } = await import('../../src/lib/reel/load');
    const loaded = loadReview(reviews, 'fresh-reel');
    writeFileSync(join(out, 'fresh-reel.mp4'), Buffer.from('preview-bytes'));
    writeFileSync(
      join(out, 'fresh-reel.json'),
      JSON.stringify({ slug: 'fresh-reel', fingerprint: reviewFingerprint(loaded) }),
    );
    const postsPath = join(dir, 'instagram-posts.json');
    writeFileSync(postsPath, '{"posts":{}}\n');
    const urls: string[] = [];
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      urls.push(url);
      if (url.includes('content_publishing_limit')) {
        return json({ data: [{ quota_usage: 0, config: { quota_total: 100 } }] });
      }
      if (url.includes('/media?') || url.endsWith('/media?fields=id,caption&limit=50')) {
        return json({ data: [] });
      }
      if (url.endsWith('/media') && init?.method === 'POST') {
        return json({ id: 'container-1' });
      }
      if (url.includes('rupload.facebook.com')) {
        return json({ success: true });
      }
      if (url.includes('status_code')) return json({ status_code: 'FINISHED' });
      if (url.endsWith('/media_publish')) return json({ id: 'media-42' });
      throw new Error(`unexpected ${url}`);
    });

    const result = await runApprove({
      slug: 'fresh-reel',
      reviewsDir: reviews,
      outDir: out,
      postsPath,
      token: 'super-secret-token',
      userId: '1789',
      fetch: fetchImpl as typeof fetch,
      now: new Date('2026-03-03T00:00:00.000Z'),
    });

    expect(result.code).toBe(0);
    expect(result.message).not.toContain('super-secret-token');
    expect(urls.some((url) => url.includes('rupload.facebook.com'))).toBe(true);
    const saved = JSON.parse(readFileSync(postsPath, 'utf8')) as { posts: Record<string, { mediaId: string }> };
    expect(saved.posts['fresh-reel']?.mediaId).toBe('media-42');
  });

  it('exits before any request when the preview is missing', async () => {
    const dir = join(tmpdir(), `qc-missing-${Date.now()}`);
    const reviews = join(dir, 'reviews');
    mkdirSync(reviews, { recursive: true });
    writeFileSync(
      join(reviews, 'fresh-reel.md'),
      `---\ntitle: Fresh\ndate: 2026-02-02\nshort: Brand new take\n---\nReady to post.\n`,
    );
    const fetchImpl = vi.fn();
    const result = await runApprove({
      slug: 'fresh-reel',
      reviewsDir: reviews,
      outDir: join(dir, 'out'),
      postsPath: join(dir, 'posts.json'),
      token: 'super-secret-token',
      userId: '1789',
      fetch: fetchImpl as typeof fetch,
    });
    expect(result.code).toBe(1);
    expect(result.message).toMatch(/preview/i);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('names a draft and does not send a request', async () => {
    const dir = join(tmpdir(), `qc-draft-${Date.now()}`);
    const reviews = join(dir, 'reviews');
    const out = join(dir, 'out');
    mkdirSync(reviews, { recursive: true });
    mkdirSync(out, { recursive: true });
    writeFileSync(
      join(reviews, 'draft-reel.md'),
      `---\ntitle: Draft Reel\ndate: 2026-02-02\nshort: Not yet\ndraft: true\n---\nStill a draft.\n`,
    );
    const { loadReview } = await import('../../src/lib/reel/load');
    const loaded = loadReview(reviews, 'draft-reel');
    writeFileSync(join(out, 'draft-reel.mp4'), Buffer.from('preview-bytes'));
    writeFileSync(
      join(out, 'draft-reel.json'),
      JSON.stringify({ slug: 'draft-reel', fingerprint: reviewFingerprint(loaded) }),
    );
    const fetchImpl = vi.fn();
    const result = await runApprove({
      slug: 'draft-reel',
      reviewsDir: reviews,
      outDir: out,
      postsPath: join(dir, 'posts.json'),
      token: 'super-secret-token',
      userId: '1789',
      fetch: fetchImpl as typeof fetch,
    });
    expect(result.code).toBe(1);
    expect(result.message).toContain('draft-reel.md');
    expect(result.message).toMatch(/draft/i);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
