import { runApprove } from '../src/lib/reel/approve.ts';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run reel:approve -- <slug>');
  process.exit(1);
}

const result = await runApprove({
  slug,
  reviewsDir: process.env.REVIEWS_DIR || 'src/content/reviews',
  outDir: process.env.REEL_OUT || 'out/reels',
  postsPath: process.env.INSTAGRAM_POSTS || 'src/content/instagram-posts.json',
  token: process.env.INSTAGRAM_ACCESS_TOKEN,
  userId: process.env.INSTAGRAM_USER_ID,
});
if (result.code === 0) console.log(result.message);
else console.error(result.message);
process.exit(result.code);
