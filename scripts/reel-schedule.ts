// Posts at most one due Reel from the schedule. Windows Task Scheduler runs this hourly.
// `--check` lists the schedule and any problems, and never contacts Instagram.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { approvalRefusal, readSidecar, runApprove } from '../src/lib/reel/approve.ts';
import { loadReview } from '../src/lib/reel/load.ts';
import { parsePosts } from '../src/lib/reel/posts.ts';
import { dueEntries, parseSchedule } from '../src/lib/reel/schedule.ts';

const reviewsDir = 'src/content/reviews';
const outDir = 'out/reels';
const postsPath = 'src/content/instagram-posts.json';

function log(message: string): void {
  console.log(message);
  mkdirSync('out', { recursive: true });
  appendFileSync('out/reel-schedule.log', `${new Date().toISOString()} ${message}\n`);
}

function problem(slug: string): string | null {
  try {
    return approvalRefusal(
      loadReview(reviewsDir, slug),
      { mp4Exists: existsSync(`${outDir}/${slug}.mp4`), record: readSidecar(`${outDir}/${slug}.json`) },
      posts,
    );
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

if (existsSync('.env')) process.loadEnvFile('.env');
const schedule = parseSchedule(readFileSync('src/content/instagram-schedule.json', 'utf8'));
const posts = parsePosts(readFileSync(postsPath, 'utf8'));

if (process.argv.includes('--check')) {
  let problems = 0;
  for (const { at, slug } of schedule) {
    const issue = posts.posts[slug] ? null : problem(slug);
    if (issue) problems += 1;
    console.log(`${at.replace('T', ' ')}  ${slug}  ${posts.posts[slug] ? 'posted' : (issue ?? 'ready')}`);
  }
  for (const name of ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_USER_ID']) {
    if (!process.env[name]) {
      problems += 1;
      console.log(`${name} is missing`);
    }
  }
  console.log(`${schedule.length} scheduled, ${problems} problem(s)`);
  process.exit(problems ? 1 : 0);
}

for (const { slug } of dueEntries(schedule, posts.posts, new Date())) {
  // A review that needs a new preview must not hold up the ones after it.
  const issue = problem(slug);
  if (issue) {
    log(`Skipped: ${issue}`);
    continue;
  }
  const result = await runApprove({
    slug,
    reviewsDir,
    outDir,
    postsPath,
    token: process.env.INSTAGRAM_ACCESS_TOKEN,
    userId: process.env.INSTAGRAM_USER_ID,
    pollIntervalMs: 5000,
  });
  log(result.code === 0 ? result.message : `Failed ${slug}: ${result.message}`);
  process.exit(result.code);
}
