const CAPTION_LIMIT = 2200;
const HASHTAG_LIMIT = 30;
const MENTION_LIMIT = 20;

export function buildCaption(
  review: { slug: string; title: string; year?: number; short: string; text: string },
  permalink: string,
): { ok: true; caption: string } | { ok: false; message: string } {
  const heading = review.year ? `${review.title} (${review.year})` : review.title;
  const caption = [heading, '', review.short, '', review.text, '', permalink].join('\n');
  const hashtags = caption.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  const mentions = caption.match(/@[\p{L}\p{N}_.]+/gu)?.length ?? 0;
  if (caption.length > CAPTION_LIMIT || hashtags > HASHTAG_LIMIT || mentions > MENTION_LIMIT) {
    return { ok: false, message: `${review.slug}: caption is too long for Instagram` };
  }
  return { ok: true, caption };
}
