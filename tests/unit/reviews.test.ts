import { describe, expect, it } from 'vitest';
import { EFFECT_NAMES, defaultEffect } from '../../src/lib/effects';
import {
  MAX_REVIEW_LENGTH,
  ReviewValidationError,
  parseReview,
  parseReviews,
  selectReviews,
  type Review,
  type ReviewSource,
} from '../../src/lib/reviews';

const FILE = 'src/content/reviews/the-thing-1982.md';

function source(overrides: Partial<ReviewSource> & { data?: Record<string, unknown> } = {}): ReviewSource {
  return {
    id: 'the-thing-1982.md',
    filePath: FILE,
    body: 'Paranoia, frozen solid.',
    ...overrides,
    data: { title: 'The Thing', date: new Date('2026-12-01'), short: 'Paranoia, frozen solid.', ...overrides.data },
  };
}

function problemsFor(src: ReviewSource): string[] {
  return parseReview(src).problems;
}

describe('required fields', () => {
  it('accepts a complete review', () => {
    const { review, problems } = parseReview(source());
    expect(problems).toEqual([]);
    expect(review).toMatchObject({ slug: 'the-thing-1982', title: 'The Thing', draft: false });
  });

  it('names the file and field when the title is missing', () => {
    expect(problemsFor(source({ data: { title: undefined } }))).toEqual([`${FILE}: title is required`]);
  });

  it('rejects an empty title', () => {
    expect(problemsFor(source({ data: { title: '  ' } }))).toEqual([`${FILE}: title is required`]);
  });

  it('names the file and field when the date is missing or invalid', () => {
    expect(problemsFor(source({ data: { date: undefined } }))).toEqual([
      `${FILE}: date must be a valid date like 2026-12-04`,
    ]);
    expect(problemsFor(source({ data: { date: 'someday' } }))).toHaveLength(1);
  });

  it('names the file and field when the short take is missing', () => {
    expect(problemsFor(source({ data: { short: undefined } }))).toEqual([`${FILE}: short is required`]);
  });

  it('requires review text', () => {
    expect(problemsFor(source({ body: '\n  \n' }))).toEqual([`${FILE}: review text is required`]);
  });
});

describe('optional fields', () => {
  it('accepts a review with no optional fields', () => {
    const { review } = parseReview(source());
    expect(review?.year).toBeUndefined();
  });

  it('accepts a valid year, effect, and draft flag', () => {
    const { review, problems } = parseReview(
      source({ data: { year: 1982, effect: 'scatter', draft: true } }),
    );
    expect(problems).toEqual([]);
    expect(review).toMatchObject({ year: 1982, effect: 'scatter', draft: true });
  });

  it('names the file and field for a three-digit year', () => {
    expect(problemsFor(source({ data: { year: 198 } }))).toEqual([`${FILE}: year must be a four-digit year`]);
  });

  it('names the file and lists valid effects for an unknown effect', () => {
    const [problem] = problemsFor(source({ data: { effect: 'explode' } }));
    expect(problem).toContain(`${FILE}: effect must be one of:`);
    for (const name of EFFECT_NAMES) expect(problem).toContain(name);
  });

  it('assigns the default effect when none is chosen', () => {
    expect(parseReview(source()).review?.effect).toBe(defaultEffect('the-thing-1982'));
  });
});

describe('length limit', () => {
  it(`accepts a review of exactly ${MAX_REVIEW_LENGTH} characters`, () => {
    expect(problemsFor(source({ body: 'a'.repeat(MAX_REVIEW_LENGTH) }))).toEqual([]);
  });

  it('rejects a 1312-character review and reports the length', () => {
    expect(problemsFor(source({ body: 'a'.repeat(1312) }))).toEqual([
      `${FILE}: review text is 1312 characters long; the limit is 1000`,
    ]);
  });

  it('ignores Markdown formatting and paragraph breaks when counting', () => {
    const { review } = parseReview(source({ body: '**Bold** and [a link](https://example.com).\n\nSecond.' }));
    expect(review?.paragraphs).toEqual(['Bold and a link.', 'Second.']);
  });
});

describe('short take', () => {
  it('accepts a short take of 9 words', () => {
    const short = 'one two three four five six seven eight nine';
    expect(parseReview(source({ data: { short } })).review?.short).toBe(short);
  });

  it('rejects a 12-word short take and reports the count', () => {
    const short = 'one two three four five six seven eight nine ten eleven twelve';
    expect(problemsFor(source({ data: { short } }))).toEqual([
      `${FILE}: short must be fewer than 10 words (it has 12)`,
    ]);
  });
});

describe('slugs', () => {
  it('uses the file name as the slug', () => {
    expect(parseReview(source({ id: 'nested/heat-1995.md' })).review?.slug).toBe('heat-1995');
  });

  it('rejects file names that are not URL-safe', () => {
    expect(problemsFor(source({ id: 'The Thing.md', filePath: 'src/content/reviews/The Thing.md' }))).toEqual([
      'src/content/reviews/The Thing.md: file name "The Thing" must use only lowercase letters, digits, and hyphens',
    ]);
  });

  it('fails on duplicate slugs and names both files', () => {
    const a = source({ id: 'heat.md', filePath: 'src/content/reviews/heat.md' });
    const b = source({ id: '1995/heat.md', filePath: 'src/content/reviews/1995/heat.md' });
    expect(() => parseReviews([a, b])).toThrowError(
      'duplicate slug "heat" is used by src/content/reviews/heat.md and src/content/reviews/1995/heat.md',
    );
  });
});

describe('parseReviews', () => {
  it('reports every problem across files in one error', () => {
    try {
      parseReviews([source({ data: { title: undefined } }), source({ id: 'b.md', filePath: 'b.md', body: '' })]);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ReviewValidationError);
      expect((error as ReviewValidationError).problems).toEqual([
        `${FILE}: title is required`,
        'b.md: review text is required',
      ]);
    }
  });
});

describe('selectReviews', () => {
  const review = (slug: string, date: string, draft = false): Review => ({
    slug,
    file: `${slug}.md`,
    title: slug,
    date: new Date(date),
    short: 'x',
    effect: 'fade',
    draft,
    paragraphs: ['x'],
    text: 'x',
  });
  const reviews = [review('oct', '2026-10-15'), review('dec', '2026-12-01'), review('nov', '2026-11-01')];

  it('orders reviews newest first', () => {
    expect(selectReviews(reviews).map((r) => r.slug)).toEqual(['dec', 'nov', 'oct']);
  });

  it('excludes drafts by default', () => {
    const withDraft = [...reviews, review('draft', '2026-12-31', true)];
    expect(selectReviews(withDraft).map((r) => r.slug)).not.toContain('draft');
  });

  it('includes drafts when requested', () => {
    const withDraft = [...reviews, review('draft', '2026-12-31', true)];
    expect(selectReviews(withDraft, { showDrafts: true })[0]?.slug).toBe('draft');
  });
});
