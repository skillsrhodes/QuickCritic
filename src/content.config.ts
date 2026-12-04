import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const reviewsDir = process.env.REVIEWS_DIR || './src/content/reviews';

// Validation happens in src/lib/reviews.ts so that every problem is reported with its file and field.
const reviews = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: isAbsolute(reviewsDir) ? pathToFileURL(`${reviewsDir}/`) : reviewsDir,
    generateId: ({ entry }) => entry,
  }),
});

export const collections = { reviews };
