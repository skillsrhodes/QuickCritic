import { defineConfig, devices } from '@playwright/test';

const serve = (dir: string, base: string, port: number) => ({
  command: `node scripts/serve.mjs --dir ${dir} --base ${base} --port ${port}`,
  url: `http://localhost:${port}${base}`,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
  webServer: [
    serve('dist-e2e', '/QuickCritic/', 4501),
    serve('dist-e2e-root', '/', 4502),
    serve('dist-e2e-empty', '/QuickCritic/', 4503),
    serve('dist-e2e-max', '/QuickCritic/', 4504),
  ],
  projects: [
    {
      name: 'site',
      testIgnore: [/empty\.spec\.ts/, /portability\.spec\.ts/, /max-length\.spec\.ts/],
      use: { baseURL: 'http://localhost:4501/QuickCritic/' },
    },
    {
      name: 'maximum-length reviews',
      testMatch: /max-length\.spec\.ts/,
      use: { baseURL: 'http://localhost:4504/QuickCritic/' },
    },
    {
      name: 'portability: project path',
      testMatch: /portability\.spec\.ts/,
      use: { baseURL: 'http://localhost:4501/QuickCritic/' },
    },
    {
      name: 'portability: domain root',
      testMatch: /portability\.spec\.ts/,
      use: { baseURL: 'http://localhost:4502/' },
    },
    {
      name: 'no reviews',
      testMatch: /empty\.spec\.ts/,
      use: { baseURL: 'http://localhost:4503/QuickCritic/' },
    },
  ],
});
