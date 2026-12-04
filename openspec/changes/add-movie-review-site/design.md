# Design

## Context

The repository is empty apart from a README (see proposal.md, Why). The owner chose:

- **Authoring:** reviews are files committed to the repo, published by redeploying. There is no admin UI or backend.
- **Hosting:** GitHub Pages first, but the output must also run on a lightweight Windows or Linux server.
- **Stack:** no preference.

The requirements live in `specs/` (`review-content`, `review-pages`, `review-animations`, `site-layout`, `site-publishing`). This document only covers how to meet them.

The owner's machine runs Node 26 LTS (v26.14), which satisfies the current Astro release (7.x, requires Node 22.23.4 or later).

## Goals / Non-Goals

**Goals:**
- Pages are pure static HTML and CSS. JavaScript only improves them (reveal timing, replay, share) and is never required to read content.
- Animations are CSS-first: keyframes, custom properties, and cross-document View Transitions. Script only toggles state.
- Content mistakes fail the build with clear messages before anything deploys.
- Adding a new reveal effect is a small, local change.

**Non-Goals:**
- Comments, search, pagination, RSS, analytics, poster images, or external movie-data lookups. These can come in follow-up changes as the owner's further specifications arrive.
- Multiple authors or any in-browser editing.
- Supporting browsers older than the last two major versions of evergreen browsers. Older browsers still get readable content, just without the extra effects.

## Decisions

### 1. Astro in static mode as the site generator
Astro builds content-driven pages to plain HTML, ships zero JavaScript by default, scopes CSS per component, and validates content with typed collections. Its `static` output is a folder that any web server can host.
- *Alternatives:* **Plain HTML plus a custom build script** has no dependencies, but we'd have to rebuild Markdown parsing, validation, the dev server, and base-path handling ourselves. **Next.js** ships a React runtime we don't need, and its static export is a secondary mode. **Eleventy** would also work well, but its content validation is less integrated.

### 2. Reviews as a content collection with schema validation
Reviews live in `src/content/reviews/<slug>.md`. Frontmatter holds `title`, `date`, `short`, `year?`, `effect?`, and `draft?`, and the Markdown body is the review text. A typed schema covers the field rules in `review-content`: required fields, a four-digit year, and `effect` limited to the catalog names. A custom check measures the plain-text body against the 1000-character limit and reports the actual length. The slug is the file name (the collection entry id). A build-time check fails on duplicate or non-URL-safe slugs.
- *Alternative:* **one JSON or YAML file holding all reviews** is easier to parse, but it makes edits and diffs noisier and goes against the one-file-per-review requirement.

### 3. Reveal effects implemented as CSS classes over pre-split text
At build time, the review component renders the text twice:
- A **visually hidden copy** of the full plain text, which screen readers announce.
- An **`aria-hidden` animated copy**, split into word and letter spans. Each span carries a `--i` index custom property.

Each effect is one CSS file, `effects/<name>.css`. It defines keyframes keyed off `[data-effect="<name>"].is-revealing` and staggers spans with `calc(var(--i) * var(--stagger))`. The `--stagger` value is computed at build time from the text length, so even a 1000-character review finishes within the 3-second budget. Each span's own animation duration is fixed, so the stagger is `(3s − duration) / (span count − 1)`, capped at a per-effect maximum so short reviews don't feel sluggish. The catalog is a single exported list, and both the schema and the default-assignment logic import it.

| Effect | Unit | Idea |
|---|---|---|
| `fade` | whole block | opacity 0 → 1 |
| `dissolve` | letters | random-order opacity and blur noise via per-span random delays computed at build |
| `typewriter` | letters | sequential appear plus a blinking caret pseudo-element |
| `blur-focus` | words | blur(12px) and letter-spacing collapse to sharp |
| `scatter` | letters | spans start at build-time random translate/rotate offsets and assemble |
| `wave` | words | translateY rise with overshoot easing, in sequence |

- *Alternatives:* **a JS animation library** (GSAP or Motion) is more powerful but adds weight and goes against CSS-first. **Splitting text in the browser** would cause layout shift and break the no-JS case.

### 4. Progressive enablement for reveal timing
By default the animated copy is fully visible, which covers the no-JS case. A tiny inline script adds `js` to `<html>` before first paint, and CSS hides the animated spans only under `.js`. An `IntersectionObserver` adds `.is-revealing` when the text enters the viewport. Replay removes and re-adds the class after forcing a reflow. Under `prefers-reduced-motion: reduce`, the effect styles are replaced with a 200ms opacity fade.
- *Alternative:* **CSS scroll-driven animations** (`animation-timeline: view()`) need no script, but they tie the animation's progress to the scroll position. That makes them a poor fit for a time-based reveal that should play once.

### 5. Deterministic default effect
When `effect` is omitted, the review gets `DEFAULT_ROTATION[hash(slug) % DEFAULT_ROTATION.length]`, using a small stable string hash such as FNV-1a. `DEFAULT_ROTATION` is a separate, append-only list, so the full catalog can grow without reshuffling every existing review. The defaults only change when that rotation list is deliberately edited.

### 6. Routes and links
- `/` is the index (`src/pages/index.astro`).
- `/reviews/[slug]/` is the review page, generated with `getStaticPaths` from non-draft entries.
- `404.astro` builds to `404.html`.
- With `build.format: 'directory'`, every review is `reviews/<slug>/index.html`, so direct URLs work on any server that serves index files, with no rewrites.
- `site` and `base` are read from environment variables, `SITE_URL` and `BASE_PATH`. They default to the GitHub Pages project URL and `/QuickCritic/`. All links go through a helper that prefixes `import.meta.env.BASE_URL`.

### 7. Page transitions with cross-document View Transitions
A global CSS rule `@view-transition { navigation: auto; }`, plus matching `view-transition-name` values on each index card's title and the review page's title, animates navigation natively. This needs no client router and no extra JavaScript. Browsers without support simply navigate normally.
- *Alternative:* **Astro's `<ClientRouter />`** supports more browsers, but it adds a client-side router and its scripts, and it makes inline-script behavior on each page more complex.

### 8. Sharing
A small script on the review page calls `navigator.share({ title, url })` when it's available and otherwise falls back to `navigator.clipboard.writeText(url)`, showing an animated "Link copied" toast. The canonical URL comes from `site` plus `base` plus the slug. Open Graph and Twitter tags (`og:title`, `og:description` with the review text, `og:url`, and `twitter:card=summary`) are rendered in a shared `<SEO>` head component.

### 9. Visual system
Design tokens (color, type scale, spacing, easing curves, durations) are defined as CSS custom properties in one global stylesheet. Layout is mobile-first, with fluid `clamp()` typography and container-based card layouts. There's one self-hosted display font with `font-display: swap`, and everything else uses the system font stack. Motion tokens all collapse to near-zero under reduced motion, so components inherit that behavior automatically.

### 10. Deployment
A GitHub Actions workflow on pushes to `main` installs dependencies with the pinned Node version, runs content checks and tests, builds, and publishes with `actions/upload-pages-artifact` and `actions/deploy-pages`. Because the deploy job depends on the build job, a validation failure leaves the live site untouched. The README documents how to serve `dist/` with nginx (`error_page 404 /404.html`) and IIS (`<httpErrors>` mapping 404 to `/404.html`), and how to set `BASE_PATH=/` for a root-hosted server.

### 11. Verification
- **Unit tests (Vitest):** schema rules, the length check, slug and duplicate detection, stagger calculation, and default-effect stability.
- **End-to-end smoke tests (Playwright, Chromium only):** index ordering; opening a review by direct URL; 404 for an unknown slug; no horizontal overflow at 320px; full text visible with JS disabled; reduced motion disables movement; the share fallback copies the URL.
- **Build size check:** a script asserts that the review page weight (excluding fonts) stays under 150 KB.

## Risks / Trade-offs

- [Local and CI Node versions could drift] → Pin Node 26 LTS in `.nvmrc` and `package.json#engines`, and have CI read the version from `.nvmrc`.
- [Letter-split effects produce many spans] → The 1000-character limit caps this at about 1000 spans per page. Only `transform`, `opacity`, and `filter` are animated, so the work stays on the GPU compositor. Span markup is kept compact (only the custom properties each effect needs), which keeps a maximum-length review page well under the 150 KB budget.
- [`dissolve` and `scatter` use random offsets, so rebuilds could shift the look] → Seed the build-time randomness from the slug, so each review always looks the same.
- [Cross-document View Transitions are not in every browser] → This is pure progressive enhancement, and navigation still works without it.
- [Duplicate text (hidden copy plus animated copy) could be double-read or double-indexed] → The animated copy is `aria-hidden`. The meta description and the hidden copy carry the canonical text.
- [The GitHub Pages project path versus a custom domain changes URLs] → `BASE_PATH` and `SITE_URL` are configurable. Moving to a custom domain later changes the host but keeps the `/reviews/<slug>/` structure.

## Migration Plan

This is a new site, so there's nothing to migrate. Deployment steps:
1. Enable GitHub Pages with "GitHub Actions" as the source in the repository settings.
2. Merge to `main`.
3. Confirm the workflow publishes the site.

To roll back, revert the commit and the workflow redeploys the previous build.

## Open Questions

- The visual direction (palette, display typeface, overall mood, such as film-noir, neon marquee, or playful pop) should come from the owner's further specifications. The token-based design lets this be decided later without changing structure.
- Whether to move to a custom domain later. This only needs a `SITE_URL` and `BASE_PATH` change.
