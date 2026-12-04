import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://skillsrhodes.github.io',
  base: process.env.BASE_PATH || '/QuickCritic/',
  outDir: process.env.OUT_DIR || './dist',
  output: 'static',
  build: {
    format: 'directory',
  },
});
