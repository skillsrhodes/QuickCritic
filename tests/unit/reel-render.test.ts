import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Review } from '../../src/lib/reviews';
import { reviewFingerprint } from '../../src/lib/reel/fingerprint';
import { readTopLevelAtoms, renderReel } from '../../src/lib/reel/render';

const require = createRequire(import.meta.url);
const ffprobe = (require('ffprobe-static') as { path: string }).path;

const review: Review = {
  slug: 'draft-reel',
  file: 'draft-reel.md',
  title: 'Draft Reel',
  date: new Date('2026-01-01T00:00:00.000Z'),
  short: 'A tiny bright take',
  year: 1999,
  effect: 'fade',
  draft: true,
  paragraphs: ['Three calm words.'],
  text: 'Three calm words.',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('local reel render', () => {
  it('writes a draft preview without using the network', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', () => {
      calls.push('fetch');
      throw new Error('network');
    });
    const outDir = await mkdtemp(join(tmpdir(), 'qc-reel-'));
    const rendered = await renderReel(review, outDir);

    expect(calls).toEqual([]);
    expect(rendered.mp4.endsWith(`${review.slug}.mp4`)).toBe(true);
    const file = await stat(rendered.mp4);
    expect(file.size).toBeGreaterThan(0);
    expect(file.size).toBeLessThan(300 * 1024 * 1024);

    const sidecar = JSON.parse(await readFile(rendered.sidecar, 'utf8')) as { fingerprint: string };
    expect(sidecar.fingerprint).toBe(reviewFingerprint(review));

    const atoms = await readTopLevelAtoms(rendered.mp4);
    expect(atoms[0]).toBe('ftyp');
    expect(atoms[1]).toBe('moov');

    const probe = JSON.parse(
      execFileSync(ffprobe, ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', rendered.mp4], {
        encoding: 'utf8',
      }),
    ) as {
      format: { duration: string };
      streams: Array<{ codec_name: string; codec_type: string; width?: number; height?: number; r_frame_rate?: string; duration?: string }>;
    };
    const duration = Number(probe.format.duration);
    expect(duration).toBeGreaterThanOrEqual(3);
    expect(duration).toBeLessThanOrEqual(15 * 60);
    expect(Math.abs(duration - rendered.timeline.durationMs / 1000)).toBeLessThan(0.2);
    const video = probe.streams.find((stream) => stream.codec_type === 'video');
    const audio = probe.streams.find((stream) => stream.codec_type === 'audio');
    expect(video).toMatchObject({ codec_name: 'h264', width: 1080, height: 1920, r_frame_rate: '30/1' });
    // The closing card is the last thing on screen, so the picture must run as long as the timeline.
    expect(Math.abs(Number(video?.duration) - rendered.timeline.durationMs / 1000)).toBeLessThan(0.1);
    expect(audio?.codec_name).toBe('aac');
  }, 180_000);
});
