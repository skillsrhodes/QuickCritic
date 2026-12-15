import { createHash } from 'node:crypto';
import type { EffectName } from '../effects';

export interface FingerprintInput {
  title: string;
  year?: number;
  short: string;
  text: string;
  effect: EffectName | string;
}

export interface PreviewSidecar {
  slug: string;
  fingerprint: string;
}

/** Stable hash of the fields a preview is allowed to post. */
export function reviewFingerprint(review: FingerprintInput): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        title: review.title,
        year: review.year ?? null,
        short: review.short,
        text: review.text,
        effect: review.effect,
      }),
    )
    .digest('hex');
}
