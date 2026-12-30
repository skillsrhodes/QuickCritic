import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import type { EffectName } from '../effects';
import type { Review } from '../reviews';
import { reviewFingerprint } from './fingerprint';
import { revealMarkup } from './markup';
import { REEL_FPS, buildTimeline, takeParagraphs, type ReelScene, type ReelTimeline } from './timeline';

const require = createRequire(import.meta.url);
const ffmpegStatic = require('ffmpeg-static') as string | null;

/** How long each bulb color stays lit on the title's sign, matching the site's "Now Showing" lights. */
const BULB_MS = 550;

const stagePath = resolve('src/reel/stage.html');

export interface RenderedReel {
  mp4: string;
  sidecar: string;
  timeline: ReelTimeline;
}

interface StageCard {
  kind: ReelScene['kind'];
  text: string;
  effect?: EffectName;
  unit?: string;
  duration?: number;
  stagger?: number;
  html?: string;
  /** Which bulb color is lit on the title's sign. */
  bulbs?: number;
  playheadMs: number;
  entranceMs: number;
}

function concatPath(file: string): string {
  return file.replace(/\\/g, '/').replace(/'/g, `'\\''`);
}

function runProcess(command: string, args: string[]): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      reject(new Error(`Could not start ffmpeg (${command}): ${error.message}`));
    });
    child.on('close', (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`ffmpeg exited ${code}\n${stderr.slice(-4000)}`));
    });
  });
}

function cardsFor(timeline: ReelTimeline): Map<string, Omit<StageCard, 'playheadMs'>> {
  const cards = new Map<string, Omit<StageCard, 'playheadMs'>>();
  for (const scene of timeline.scenes) {
    if (scene.kind === 'short' || scene.kind === 'long') {
      const markup = revealMarkup(
        takeParagraphs(scene.text),
        scene.effect!,
        `${scene.id}:${timeline.effect}`,
        { capped: scene.kind === 'long' },
      );
      cards.set(scene.id, {
        kind: scene.kind,
        text: scene.text,
        effect: scene.effect,
        unit: markup.unit,
        duration: markup.duration,
        stagger: markup.stagger,
        html: markup.html,
        entranceMs: scene.entranceMs,
      });
    } else {
      cards.set(scene.id, { kind: scene.kind, text: scene.text, entranceMs: scene.entranceMs });
    }
  }
  return cards;
}

/** Renders one review to an MP4 and a fingerprint sidecar. Does not touch the network. */
export async function renderReel(review: Review, outDir = 'out/reels'): Promise<RenderedReel> {
  if (!ffmpegStatic) throw new Error('The ffmpeg binary is missing. Reinstall ffmpeg-static and allow its install script.');

  const timeline = buildTimeline(review);
  const directory = resolve(outDir);
  await mkdir(directory, { recursive: true });
  const framesDir = await mkdtemp(join(tmpdir(), 'quickcritic-reel-'));
  const frameFiles: { file: string; duration: number }[] = [];

  try {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 1080, height: 1920 },
        deviceScaleFactor: 1,
      });
      await page.goto(pathToFileURL(stagePath).href);
      // Fonts load on first use, and the longer take is measured to size it, so load them all up front.
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
      const prepared = cardsFor(timeline);
      const frameMs = 1000 / REEL_FPS;
      let index = 0;

      for (const scene of timeline.scenes) {
        const base = prepared.get(scene.id)!;
        for (let frame = 0; frame < scene.entranceFrames; frame += 1) {
          const file = join(framesDir, `f${String(index).padStart(5, '0')}.png`);
          await paint(page, { ...base, playheadMs: frame * frameMs });
          await page.screenshot({ path: file, type: 'png' });
          frameFiles.push({ file, duration: 1 / REEL_FPS });
          index += 1;
        }
        // A hold is one still, except on the title card, which needs a still per blink.
        const blinkFrames = scene.kind === 'title' ? (BULB_MS * REEL_FPS) / 1000 : scene.holdFrames;
        for (let blink = 0, from = 0; from < scene.holdFrames; blink += 1) {
          const to = Math.min(scene.holdFrames, Math.round((blink + 1) * blinkFrames));
          const file = join(framesDir, `f${String(index).padStart(5, '0')}.png`);
          await paint(page, { ...base, bulbs: blink % 2, playheadMs: scene.entranceMs });
          await page.screenshot({ path: file, type: 'png' });
          frameFiles.push({ file, duration: (to - from) / REEL_FPS });
          index += 1;
          from = to;
        }
      }
    } finally {
      await browser.close();
    }

    const listPath = join(framesDir, 'frames.txt');
    const lines = ['ffconcat version 1.0'];
    for (const frame of frameFiles) {
      lines.push(`file '${concatPath(frame.file)}'`, `duration ${frame.duration}`);
    }
    const last = frameFiles.at(-1);
    if (last) lines.push(`file '${concatPath(last.file)}'`);
    await writeFile(listPath, lines.join('\n'));

    const mp4 = join(directory, `${review.slug}.mp4`);
    await runProcess(ffmpegStatic, [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath,
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=48000:cl=stereo',
      // The last image's duration is lost in the concat list, so repeat it until -t ends the movie.
      '-vf',
      `fps=${REEL_FPS},tpad=stop_mode=clone:stop=-1`,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(REEL_FPS),
      '-preset',
      'veryfast',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ac',
      '2',
      '-t',
      (timeline.durationMs / 1000).toFixed(3),
      mp4,
    ]);

    const sidecar = join(directory, `${review.slug}.json`);
    await writeFile(
      sidecar,
      `${JSON.stringify({ slug: review.slug, fingerprint: reviewFingerprint(review) }, null, 2)}\n`,
    );
    return { mp4, sidecar, timeline };
  } finally {
    await rm(framesDir, { recursive: true, force: true });
  }
}

async function paint(page: import('@playwright/test').Page, card: StageCard): Promise<void> {
  await page.evaluate((payload) => {
    (window as unknown as { renderScene: (value: StageCard) => void }).renderScene(payload);
  }, card);
}

export function topLevelAtoms(file: Buffer): string[] {
  const types: string[] = [];
  let offset = 0;
  while (offset + 8 <= file.length && types.length < 6) {
    let size = file.readUInt32BE(offset);
    const type = file.toString('ascii', offset + 4, offset + 8);
    if (size === 1 && offset + 16 <= file.length) size = Number(file.readBigUInt64BE(offset + 8));
    if (!Number.isFinite(size) || size < 8) break;
    types.push(type);
    offset += size;
  }
  return types;
}

export async function readTopLevelAtoms(file: string): Promise<string[]> {
  return topLevelAtoms(await readFile(file));
}
