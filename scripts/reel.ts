import { loadReview } from '../src/lib/reel/load.ts';
import { renderReel } from '../src/lib/reel/render.ts';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run reel -- <slug>');
  process.exit(1);
}

try {
  const review = loadReview(process.env.REVIEWS_DIR || 'src/content/reviews', slug);
  const rendered = await renderReel(review, process.env.REEL_OUT || 'out/reels');
  console.log(rendered.mp4);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
