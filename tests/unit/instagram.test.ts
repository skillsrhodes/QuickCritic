import { describe, expect, it, vi } from 'vitest';
import { publishReel } from '../../src/lib/reel/instagram';

const permalink = 'https://reviews.example.com/reviews/fresh-reel/';
const token = 'super-secret-token';

function harness(handler: (url: string, init: RequestInit | undefined, urls: string[]) => Response) {
  const urls: string[] = [];
  const logs: string[] = [];
  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    urls.push(`${init?.method ?? 'GET'} ${url}`);
    return handler(url, init, urls);
  });
  return { urls, logs, fetchImpl };
}

describe('Instagram publishing client', () => {
  it('names a missing token and does not call fetch', async () => {
    const { fetchImpl } = harness(() => json({}));
    const result = await publishReel({
      slug: 'fresh-reel',
      token: '',
      userId: '1789',
      video: Buffer.from('x'),
      caption: 'caption',
      permalink,
      fetch: fetchImpl as typeof fetch,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('INSTAGRAM_ACCESS_TOKEN');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('stops when the publishing quota is exhausted', async () => {
    const { urls, fetchImpl } = harness((url) => {
      if (!url.includes('content_publishing_limit')) throw new Error(`should not call ${url}`);
      return json({ data: [{ quota_usage: 100, config: { quota_total: 100 } }] });
    });
    const result = await publishReel({
      slug: 'fresh-reel',
      token,
      userId: '1789',
      video: Buffer.from('x'),
      caption: 'caption',
      permalink,
      fetch: fetchImpl as typeof fetch,
      log: () => {},
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.quota).toBe(true);
    expect(urls.some((url) => url.includes('/media'))).toBe(false);
  });

  it('does not publish when the container ends in ERROR', async () => {
    const { urls, logs, fetchImpl } = harness((url) => {
      if (url.includes('content_publishing_limit')) return json({ data: [{ quota_usage: 1, config: { quota_total: 100 } }] });
      if (url.includes('fields=id,caption')) return json({ data: [] });
      if (url.endsWith('/media')) return json({ id: 'container-err' });
      if (url.includes('rupload.facebook.com')) return json({ success: true });
      if (url.includes('status_code')) return json({ status_code: 'ERROR' });
      if (url.includes('media_publish')) throw new Error('published after error');
      throw new Error(url);
    });
    const result = await publishReel({
      slug: 'fresh-reel',
      token,
      userId: '1789',
      video: Buffer.from('x'),
      caption: 'caption',
      permalink,
      fetch: fetchImpl as typeof fetch,
      log: (message) => logs.push(message),
      pollIntervalMs: 0,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('fresh-reel');
    expect(result.error).not.toContain(token);
    expect(logs.join('\n')).not.toContain(token);
    expect(urls.some((url) => url.includes('media_publish'))).toBe(false);
  });

  it('confirms a resumable Reel upload and returns only the media id', async () => {
    const bodies: string[] = [];
    const { logs, fetchImpl } = harness((url, init) => {
      if (init?.body instanceof URLSearchParams) bodies.push(init.body.toString());
      if (url.includes('content_publishing_limit')) return json({ data: [{ quota_usage: 1, config: { quota_total: 100 } }] });
      if (url.includes('fields=id,caption')) return json({ data: [] });
      if (url.endsWith('/media')) return json({ id: 'container-ok' });
      if (url.includes('rupload.facebook.com')) return json({ success: true });
      if (url.includes('status_code')) return json({ status_code: 'FINISHED' });
      if (url.includes('media_publish')) return json({ id: 'media-99' });
      throw new Error(url);
    });
    const result = await publishReel({
      slug: 'fresh-reel',
      token,
      userId: '1789',
      video: Buffer.from('movie-bytes'),
      caption: 'Hello caption',
      permalink,
      fetch: fetchImpl as typeof fetch,
      log: (message) => logs.push(message),
      pollIntervalMs: 0,
    });
    expect(result).toEqual({ ok: true, mediaId: 'media-99' });
    expect(bodies.some((body) => body.includes('media_type=REELS') && body.includes('upload_type=resumable') && body.includes('share_to_feed=true'))).toBe(true);
    expect(logs.join('\n')).not.toContain(token);
  });

  it('treats a caption that already contains the permalink as posted', async () => {
    const { urls, fetchImpl } = harness((url) => {
      if (url.includes('content_publishing_limit')) return json({ data: [{ quota_usage: 0, config: { quota_total: 100 } }] });
      if (url.includes('fields=id,caption')) {
        return json({ data: [{ id: 'media-existing', caption: `Watch it\n${permalink}` }] });
      }
      throw new Error(`should not call ${url}`);
    });
    const result = await publishReel({
      slug: 'fresh-reel',
      token,
      userId: '1789',
      video: Buffer.from('x'),
      caption: 'caption',
      permalink,
      fetch: fetchImpl as typeof fetch,
    });
    expect(result).toEqual({ ok: true, mediaId: 'media-existing', existing: true });
    expect(urls.some((url) => url.includes('rupload'))).toBe(false);
  });
});

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
