import { getCollection } from 'astro:content';
import { parseReviews, selectReviews, type Review } from './reviews';

export const SHOW_DRAFTS = process.env.SHOW_DRAFTS === '1';

let cached: Promise<Review[]> | undefined;

/** Validated reviews that should be on the site, newest first. Fails the build on invalid files. */
export function getReviews(): Promise<Review[]> {
  cached ??= getCollection('reviews').then((entries) =>
    selectReviews(
      parseReviews(entries.map(({ id, filePath, data, body }) => ({ id, filePath, data, body }))),
      { showDrafts: SHOW_DRAFTS },
    ),
  );
  return cached;
}
