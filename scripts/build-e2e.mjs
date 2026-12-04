// Builds the site variants the end-to-end tests run against. Builds run one at a time
// because they share Astro's content cache.
import { spawnSync } from 'node:child_process';

export const VARIANTS = [
  { name: 'project path', env: { OUT_DIR: './dist-e2e', BASE_PATH: '/QuickCritic/' } },
  { name: 'domain root', env: { OUT_DIR: './dist-e2e-root', BASE_PATH: '/', SITE_URL: 'http://localhost:4502' } },
  {
    name: 'no reviews',
    env: { OUT_DIR: './dist-e2e-empty', BASE_PATH: '/QuickCritic/', REVIEWS_DIR: './tests/fixtures/empty-reviews' },
  },
  {
    name: 'maximum-length reviews',
    env: { OUT_DIR: './dist-e2e-max', BASE_PATH: '/QuickCritic/', REVIEWS_DIR: './tests/fixtures/max-length-reviews' },
  },
];

for (const variant of VARIANTS) {
  console.log(`\nBuilding e2e variant: ${variant.name}`);
  const result = spawnSync('npx astro build', {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...variant.env },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
