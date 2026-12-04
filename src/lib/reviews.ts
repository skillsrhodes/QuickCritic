import { z } from 'astro/zod';
import { EFFECT_NAMES, defaultEffect, type EffectName } from './effects';
import { textLength, toParagraphs } from './text';

export const MAX_REVIEW_LENGTH = 1000;
/** Short takes must have fewer words than this. */
export const SHORT_TAKE_WORD_LIMIT = 10;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const required = (what: string) => ({
  error: (issue: { input?: unknown }) => (issue.input === undefined ? 'is required' : `must be ${what}`),
});

export const reviewFrontmatter = z.object({
  title: z.string(required('text')).trim().min(1, 'is required'),
  date: z.coerce.date({ error: 'must be a valid date like 2026-12-04' }),
  short: z
    .string(required('text'))
    .trim()
    .min(1, 'is required')
    .superRefine((value, ctx) => {
      const words = value.split(/\s+/).length;
      if (words >= SHORT_TAKE_WORD_LIMIT) {
        ctx.addIssue({
          code: 'custom',
          message: `must be fewer than ${SHORT_TAKE_WORD_LIMIT} words (it has ${words})`,
        });
      }
    }),
  year: z
    .number({ error: 'must be a four-digit year' })
    .int('must be a four-digit year')
    .min(1000, 'must be a four-digit year')
    .max(9999, 'must be a four-digit year')
    .optional(),
  effect: z.enum(EFFECT_NAMES, { error: `must be one of: ${EFFECT_NAMES.join(', ')}` }).optional(),
  draft: z.boolean({ error: 'must be true or false' }).optional(),
});

/** A review file as handed over by the content loader. */
export interface ReviewSource {
  /** Path of the file relative to the reviews folder, e.g. `the-thing-1982.md`. */
  id: string;
  /** Path used in error messages, e.g. `src/content/reviews/the-thing-1982.md`. */
  filePath?: string;
  data: unknown;
  body?: string;
}

export interface Review {
  slug: string;
  file: string;
  title: string;
  date: Date;
  /** One-line take shown on the index. */
  short: string;
  year?: number;
  effect: EffectName;
  draft: boolean;
  paragraphs: string[];
  /** Plain review text, paragraphs joined by blank lines. */
  text: string;
}

export class ReviewValidationError extends Error {
  constructor(readonly problems: string[]) {
    super(
      `Found ${problems.length} problem${problems.length === 1 ? '' : 's'} in review files:\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'ReviewValidationError';
  }
}

export function slugFromId(id: string): string {
  const name = id.split(/[\\/]/).pop() ?? id;
  return name.replace(/\.[^.]+$/, '');
}

/** Validates one review file, returning the review or the list of problems found in it. */
export function parseReview(source: ReviewSource): { review?: Review; problems: string[] } {
  const file = source.filePath ?? source.id;
  const problems: string[] = [];
  const slug = slugFromId(source.id);

  if (!SLUG_PATTERN.test(slug)) {
    problems.push(`${file}: file name "${slug}" must use only lowercase letters, digits, and hyphens`);
  }

  const parsed = reviewFrontmatter.safeParse(source.data ?? {});
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path.length ? issue.path.join('.') : 'frontmatter';
      problems.push(`${file}: ${field} ${issue.message}`);
    }
  }

  const paragraphs = toParagraphs(source.body ?? '');
  const length = textLength(paragraphs);
  if (length === 0) {
    problems.push(`${file}: review text is required`);
  } else if (length > MAX_REVIEW_LENGTH) {
    problems.push(`${file}: review text is ${length} characters long; the limit is ${MAX_REVIEW_LENGTH}`);
  }

  if (problems.length || !parsed.success) return { problems };

  const data = parsed.data;
  return {
    problems,
    review: {
      slug,
      file,
      title: data.title,
      date: data.date,
      short: data.short,
      year: data.year,
      effect: data.effect ?? defaultEffect(slug),
      draft: data.draft ?? false,
      paragraphs,
      text: paragraphs.join('\n\n'),
    },
  };
}

/** Validates every review file and throws one error listing all problems if any are invalid. */
export function parseReviews(sources: ReviewSource[]): Review[] {
  const problems: string[] = [];
  const reviews: Review[] = [];
  const filesBySlug = new Map<string, string[]>();

  for (const source of sources) {
    const result = parseReview(source);
    problems.push(...result.problems);
    if (result.review) reviews.push(result.review);

    const slug = slugFromId(source.id);
    filesBySlug.set(slug, [...(filesBySlug.get(slug) ?? []), source.filePath ?? source.id]);
  }

  for (const [slug, files] of filesBySlug) {
    if (files.length > 1) problems.push(`duplicate slug "${slug}" is used by ${files.join(' and ')}`);
  }

  if (problems.length) throw new ReviewValidationError(problems);
  return reviews;
}

/** Published reviews (plus drafts when requested), newest first. */
export function selectReviews(reviews: Review[], { showDrafts = false } = {}): Review[] {
  return reviews
    .filter((r) => showDrafts || !r.draft)
    .toSorted((a, b) => b.date.getTime() - a.date.getTime() || a.title.localeCompare(b.title));
}
