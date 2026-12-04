// Fails if any review page's HTML plus the CSS, JavaScript, and images it loads (fonts excluded)
// exceeds the budget. Sizes are uncompressed, so real transfers are smaller.
// Usage: node scripts/check-size.mjs [--dir dist] [--base /QuickCritic/] [--budget 150]
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    dir: { type: 'string', default: 'dist' },
    base: { type: 'string', default: process.env.BASE_PATH || '/QuickCritic/' },
    budget: { type: 'string', default: '150' },
  },
});

const budgetBytes = Number(values.budget) * 1024;
const base = values.base.endsWith('/') ? values.base : `${values.base}/`;
const FONT = /\.(woff2?|ttf|otf|eot)$/i;
const ASSET_PATTERNS = [
  /<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"/g,
  /<link[^>]+href="([^"]+)"[^>]*rel="stylesheet"/g,
  /<script[^>]+src="([^"]+)"/g,
  /<img[^>]+src="([^"]+)"/g,
  /<link[^>]+rel="icon"[^>]*href="([^"]+)"/g,
];

function assetsIn(html) {
  const urls = new Set();
  for (const pattern of ASSET_PATTERNS) for (const match of html.matchAll(pattern)) urls.add(match[1]);
  return [...urls].filter((url) => url.startsWith('/') && !FONT.test(url));
}

async function sizeOf(url) {
  const path = join(values.dir, url.startsWith(base) ? url.slice(base.length) : url);
  return (await stat(path)).size;
}

const reviewsDir = join(values.dir, 'reviews');
const slugs = await readdir(reviewsDir).catch(() => []);
let failed = false;

for (const slug of slugs) {
  const htmlPath = join(reviewsDir, slug, 'index.html');
  const html = await readFile(htmlPath, 'utf8');
  let total = Buffer.byteLength(html);
  for (const url of assetsIn(html)) total += await sizeOf(url);

  const kb = (total / 1024).toFixed(1);
  const ok = total <= budgetBytes;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${kb.padStart(6)} KB  reviews/${slug}/`);
}

if (!slugs.length) console.log('No review pages found.');
if (failed) {
  console.error(`\nOne or more review pages exceed the ${values.budget} KB budget (fonts excluded).`);
  process.exit(1);
}
