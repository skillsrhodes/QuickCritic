import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReviews, type Review } from '../reviews';

export function parseFrontmatter(raw: string): { data: Record<string, unknown>; body: string } {
  const text = raw.replace(/^\uFEFF/, '');
  if (!text.startsWith('---')) return { data: {}, body: text };
  const end = text.indexOf('\n---', 3);
  if (end < 0) return { data: {}, body: text };
  const yaml = text.slice(text.indexOf('\n') + 1, end);
  const body = text.slice(end + 4).replace(/^\r?\n/, '');
  const data: Record<string, unknown> = {};
  for (const line of yaml.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(trimmed);
    if (!match) continue;
    const key = match[1]!;
    let value = match[2]!.trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value === 'true' || value === 'false') data[key] = value === 'true';
    else if (key === 'year' && /^\d+$/.test(value)) data[key] = Number(value);
    else if (value !== '') data[key] = value;
  }
  return { data, body };
}

/** Every review file in a folder, including drafts. */
export function loadReviews(directory: string): Review[] {
  const files = readdirSync(directory).filter((name) => name.endsWith('.md'));
  return parseReviews(
    files.map((name) => {
      const filePath = join(directory, name);
      const { data, body } = parseFrontmatter(readFileSync(filePath, 'utf8'));
      return { id: name, filePath, data, body };
    }),
  );
}

export function loadReview(directory: string, slug: string): Review {
  const review = loadReviews(directory).find((item) => item.slug === slug);
  if (!review) throw new Error(`No review file for ${slug}`);
  return review;
}
