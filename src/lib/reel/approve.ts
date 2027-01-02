import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Review } from '../reviews';
import { absoluteReviewUrl } from './timeline';
import { buildCaption } from './caption';
import { reviewFingerprint, type PreviewSidecar } from './fingerprint';
import { publishReel } from './instagram';
import { parsePosts, recordPost, type PostsFile } from './posts';

export function approvalRefusal(
  review: Review,
  preview: { mp4Exists: boolean; record: PreviewSidecar | null },
  posts: PostsFile,
): string | null {
  const name = review.file || review.slug;
  if (review.draft) return `${name} is a draft`;
  if (!preview.mp4Exists || !preview.record) return `${name}: generate a preview first`;
  if (preview.record.fingerprint !== reviewFingerprint(review)) return `${name}: generate a new preview`;
  if (posts.posts[review.slug]) return `${name} is already posted`;
  return null;
}

export interface ApproveOptions {
  slug: string;
  reviewsDir: string;
  outDir?: string;
  postsPath?: string;
  token?: string;
  userId?: string;
  fetch?: typeof fetch;
  now?: Date;
  pollIntervalMs?: number;
  log?: (message: string) => void;
  load?: (directory: string, slug: string) => Review;
}

export interface ApproveOutcome {
  code: number;
  message: string;
}

export function readSidecar(file: string): PreviewSidecar | null {
  if (!existsSync(file)) return null;
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as Partial<PreviewSidecar>;
  if (!parsed.fingerprint || !parsed.slug) return null;
  return { fingerprint: parsed.fingerprint, slug: parsed.slug };
}

/** Approves one local preview. Returns before any network call when the preview cannot be posted. */
export async function runApprove(options: ApproveOptions): Promise<ApproveOutcome> {
  const { loadReview } = await import('./load');
  const load = options.load ?? loadReview;
  let review: Review;
  try {
    review = load(options.reviewsDir, options.slug);
  } catch (error) {
    return { code: 1, message: error instanceof Error ? error.message : String(error) };
  }

  const outDir = options.outDir ?? 'out/reels';
  const mp4Path = join(outDir, `${options.slug}.mp4`);
  const sidecarPath = join(outDir, `${options.slug}.json`);
  const postsPath = options.postsPath ?? 'src/content/instagram-posts.json';
  const posts = existsSync(postsPath) ? parsePosts(readFileSync(postsPath, 'utf8')) : { posts: {} };
  const refusal = approvalRefusal(
    review,
    { mp4Exists: existsSync(mp4Path), record: readSidecar(sidecarPath) },
    posts,
  );
  if (refusal) return { code: 1, message: refusal };

  const permalink = absoluteReviewUrl(review.slug);
  const caption = buildCaption(review, permalink);
  if (!caption.ok) return { code: 1, message: caption.message };

  const result = await publishReel({
    slug: review.slug,
    token: options.token ?? '',
    userId: options.userId ?? '',
    video: readFileSync(mp4Path),
    caption: caption.caption,
    permalink,
    fetch: options.fetch,
    log: options.log,
    pollIntervalMs: options.pollIntervalMs ?? 0,
  });
  if (!result.ok) return { code: 1, message: result.error };

  const next = recordPost(posts, review.slug, result.mediaId, (options.now ?? new Date()).toISOString());
  writeFileSync(postsPath, `${JSON.stringify(next, null, 2)}\n`);
  return { code: 0, message: `Posted ${review.slug} as ${result.mediaId}` };
}
