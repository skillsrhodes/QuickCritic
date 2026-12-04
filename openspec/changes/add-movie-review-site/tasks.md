# Tasks

## 1. Project setup

- [x] 1.1 Scaffold an Astro project at the repo root in static mode with TypeScript (strict), `build.format: 'directory'`, and `site`/`base` read from `SITE_URL`/`BASE_PATH` with GitHub Pages defaults; verify `npm run build` produces `dist/index.html`
- [x] 1.2 Pin Node 26 LTS in `.nvmrc` and `package.json#engines`, add `.gitignore` for `dist/`, `node_modules/`, and `.astro/`; verify `npm install` succeeds on the pinned Node
- [x] 1.3 Add Vitest and Playwright (Chromium) with `npm test` and `npm run test:e2e` scripts; verify both commands run (with zero tests passing) without configuration errors

## 2. Review content model

- [x] 2.1 Define the effect catalog list (`fade`, `dissolve`, `typewriter`, `blur-focus`, `scatter`, `wave`) and the separate append-only default rotation list in one module; verify a unit test asserts the catalog has at least six unique names
- [x] 2.2 Define the `reviews` content collection schema (required `title`, `date`, body; optional `year`, `effect` from the catalog, `draft`); verify unit tests cover a missing title, a three-digit year, and an unknown effect each failing with the file and field named
- [x] 2.3 Add build-time checks for the 1000-character plain-text limit (reporting actual length), URL-safe slugs, and duplicate slugs; verify unit tests cover lengths 1000 (pass) and 1312 (fail), and duplicate detection naming both files
- [x] 2.4 Implement the review query helper that excludes drafts unless `SHOW_DRAFTS=1` and sorts newest-first; verify unit tests cover draft exclusion, draft inclusion when enabled, and ordering
- [x] 2.5 Add 4–6 sample reviews (one draft, mixed optional fields, mixed explicit and default effects) and document the review file format, fields, limits, and draft flag in the README; verify `npm run build` succeeds and the draft is absent from `dist/`

## 3. Visual system and layout shell

- [x] 3.1 Create the global stylesheet with design tokens (color, fluid type scale, spacing, easing, durations), a mobile-first base, visible focus styles, and reduced-motion overrides that collapse motion tokens; verify the tokens are applied by building and inspecting a page at 320px and 1440px
- [x] 3.2 Build the base layout with header/footer, self-hosted display font with `font-display: swap`, the inline script that adds `js` to `<html>`, and the global `@view-transition { navigation: auto; }` rule; verify pages render with and without JavaScript
- [x] 3.3 Build the shared head metadata component (title, description, canonical URL, Open Graph, Twitter card) using base-aware absolute URLs; verify a unit or build-output test finds correct `og:title`, `og:description`, and `og:url` on a review page

## 4. Review reveal animations

- [x] 4.1 Build the review text component that renders a visually hidden full-text copy and an `aria-hidden` animated copy split into word/letter spans with `--i` indices and a build-computed `--stagger` that keeps 1000 characters under 3 seconds; verify unit tests for the stagger calculation and a build-output check that both copies exist
- [x] 4.2 Implement the deterministic default effect (stable string hash of slug over the default rotation list) and slug-seeded random offsets for `dissolve` and `scatter`; verify unit tests show the same slug always yields the same effect and offsets
- [x] 4.3 Implement the six effect stylesheets keyed by `data-effect` and `.is-revealing`, animating only transform, opacity, and filter, each with a reduced-motion fallback to a brief opacity fade; verify each effect visually in the dev server with a sample review
- [x] 4.4 Add the reveal controller script (IntersectionObserver starts reveal on entering the viewport, replay button restarts it); verify e2e tests that the reveal starts on scroll for off-screen text and that replay re-adds the revealing state
- [x] 4.5 Add e2e tests for accessibility of the reveal: full text visible with JavaScript disabled, the accessible name/text of the review is whole words, and reduced-motion emulation produces no transform animation

## 5. Pages and direct links

- [x] 5.1 Build the index page listing published reviews newest-first with title, year, and date, linking to each review, with staggered entrance animation and an empty-state message; verify e2e tests for ordering, link navigation, and the empty state (via a fixture build with no reviews)
- [x] 5.2 Build the review page at `/reviews/[slug]/` with details, short take, animated text, replay control, back link, and matching `view-transition-name` on the title; verify e2e test that opening a direct URL in a fresh context loads the review
- [x] 5.3 Add the share control (native share when available, clipboard fallback with animated confirmation toast); verify an e2e test that the fallback copies the review's direct URL and shows the confirmation
- [x] 5.4 Build the styled `404` page linking to the index; verify `dist/404.html` exists and an e2e test that an unknown slug shows it on the preview server
- [x] 5.5 Verify responsive and touch requirements with e2e tests at 320px, 768px, and 1440px asserting no horizontal overflow on the index, a review page, and the 404 page, and that controls are at least 44×44px

## 6. Publishing

- [x] 6.1 Add a page-weight check script that fails if any review page's HTML, CSS, JS, and images (excluding fonts) exceed 150 KB; verify it runs in `npm run check:size` and passes on the sample content
- [x] 6.2 Add the GitHub Actions workflow (on push to `main`: install with pinned Node, run unit tests, e2e tests, build, size check, then deploy via `upload-pages-artifact`/`deploy-pages` in a dependent job); verify the workflow file passes `actionlint` or a dry run and that the deploy job `needs` the build job
- [x] 6.3 Document in the README: local preview (`npm run dev`, with `SHOW_DRAFTS=1` for drafts), building for a root path (`BASE_PATH=/`), serving `dist/` with nginx and IIS including 404 error-page configuration, and enabling GitHub Pages with the Actions source; verify each documented command runs as written
- [x] 6.4 Verify base-path portability by building with `BASE_PATH=/QuickCritic/` and `BASE_PATH=/` and running the direct-link and asset-loading e2e tests against both outputs served by a plain static file server

## 7. Short takes and tagline

- [x] 7.1 Add a required `short` field (fewer than 10 words, reporting the actual word count when too long) to the review schema, sample reviews, and fixtures, and document it in the README; verify unit tests cover a missing short take, 9 words (pass), and 12 words (fail)
- [x] 7.2 Show the short take instead of tags on index cards with a "Read the longer take" call to action, and change the header tagline to "Small Takes on the Big Screen"; verify e2e tests that cards show the short take and no tags, and that the tagline text is correct
- [x] 7.3 Show the short take on the review page above the longer take; verify an e2e test that the page contains both the short take and the longer take
- [x] 7.4 Remove tags from the schema, sample reviews, pages, README, and tests; verify unit and e2e tests no longer mention tags

## Workflow follow-up

- Enable GitHub Pages (source: GitHub Actions) in the repository settings and confirm the first deployment is live.
- Archive the change after the owner reviews the deployed site.
