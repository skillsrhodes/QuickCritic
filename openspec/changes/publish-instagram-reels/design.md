# Design

## Context

Reviews are Markdown files validated by `src/lib/reviews.ts`. Each has a title, date, short take (fewer than 10 words), longer take (at most 1000 characters), an optional year, and a reveal effect. The effect catalog and the slug-based default live in `src/lib/effects.ts`. Effect CSS lives in `src/styles/effects/`. The on-site reveal is built to finish within 3 seconds (`REVEAL_BUDGET_MS`); that budget is for the webpage, not for this movie.

The site is a static Astro build. `astro.config.mjs` sets `site` from `SITE_URL` (default `https://skillsrhodes.github.io`) and `base` from `BASE_PATH` (default `/QuickCritic/`). GitHub Actions in `.github/workflows/deploy.yml` tests, builds, and deploys `dist/` to GitHub Pages. Page weight is checked on that output. Playwright and Node 26 are already in the toolchain. There is no server and no Instagram integration.

See proposal.md for why this change exists. Behavior is fixed in `specs/review-reels/spec.md` and `specs/instagram-publishing/spec.md`.

## Goals / Non-Goals

**Goals:**

- Render one deterministic 1080×1920 MP4 per review from the existing review fields and effect CSS, on the owner's machine, for them to watch.
- Post that same file only after the owner approves it, using a resumable upload so the website never has to host the video.
- Keep a secret-free record of posts so a second approval does not upload again.

**Non-Goals:**

- An OAuth or account-linking UI. One owner token, supplied as a secret.
- Reposting a review after it has been edited.
- Stories, carousels, cover images, music, or burned-in subtitles beyond the on-screen words.
- Matching the webpage's 3-second reveal, or honoring `prefers-reduced-motion` inside the rendered file. The movie always plays the review's effect.

## Decisions

### 1. A seekable reel stage, captured frame by frame

Add a reel document that is not an Astro page and is never emitted into `dist/`. It reuses the site's color tokens, `@fontsource` files for Bebas Neue and Libre Baskerville, and the effect stylesheets. It does not load `reveal-reduced-motion.css`. The document accepts a review payload and a time position, and paints that instant with animations paused and seeked (`animation-delay` set from the playhead).

A Node 26 script (type-stripping, so it can import `src/lib/reviews.ts`) builds a timeline, opens the document in Playwright at 1080×1920, screenshots the entrance at 30 fps, and screenshots each hold once. `ffmpeg-static` encodes those frames with the concat demuxer.

The timeline:

- Title card, 2.5 seconds, including the year when present. The title sits in the site's "Now Showing" sign, whose bulbs swap color every 0.55 seconds. The title is cream. The QuickCritic name and the italic tagline sit small and gold near the bottom, so the title leads.
- Short take entrance using the review's effect, then a hold of `max(2s, 0.4s × word count)`.
- Longer take on one card, never split. It starts at 64px and shrinks until the whole take fits a 1300px-tall area. It plays the same effect, then holds `0.34s × word count`.
- Closing card, 2.5 seconds, with the QuickCritic name and the absolute permalink.

Entrance length comes from the effect's own duration and stagger in `EFFECTS`, applied to that card's unit count. The short take is not passed through `revealTiming`'s 3-second budget; the longer take is, because a 1000-character take at full stagger would need most of a minute to appear.

**Alternatives:** Remotion would reimplement every effect in React. Recording the live review page in real time would keep the article layout and the 3-second reveal, and the duration would vary by machine. Frame capture from a seekable stage keeps the CSS and makes duration a function of the timeline.

### 2. MP4 layout

Encode with `libx264`, `yuv420p`, 30 fps, `-movflags +faststart`, and no input that carries an edit list. Mux a silent stereo AAC track (`anullsrc`) of the same duration. Write the file to `out/reels/<slug>.mp4` and gitignore `out/`. The site build does not read that directory, so `check-size` stays about the website.

**Alternatives:** A public `video_url` on GitHub Pages would put large files in `dist/` and race the Pages deploy, because Meta fetches the URL while the container is created. Resumable upload removes that race.

### 3. Preview, then approve

`npm run reel -- <slug>` renders any one review, drafts included, and does not touch the network. It writes `out/reels/<slug>.mp4` and `out/reels/<slug>.json`. The JSON holds a fingerprint of the title, year, short take, longer take, and effect, and the command prints the absolute path of the MP4 so the owner can watch it.

`npm run reel:approve -- <slug>` uploads that existing MP4. It refuses, before any Instagram call, when any of these is true:

- the review is a draft
- the MP4 or the fingerprint file is missing
- the fingerprint does not match the current review
- the slug is already in the posts file

`src/content/instagram-posts.json` maps a slug to `{ mediaId, postedAt }` and is written only after Instagram confirms `media_publish`. It contains no secrets. The owner commits it after a successful approval. There is no baseline file and no automatic selection: a push never posts, including reviews that already exist and reviews added later.

Before creating a container, approval also lists recent media for the account and treats a caption that already contains that review's permalink as already posted, backfilling the posts file with that media id. That covers a crash between a successful publish and the ledger write.

Editing a slug that is already in the posts file never creates another container. Editing a slug that is not yet posted invalidates the old fingerprint, so the owner runs `npm run reel` again and then approves the new file.

### 4. Instagram call sequence

Pin Graph API `v27.0`. Use a long-lived token for the owner's professional account (Facebook Login for the account, which is the path that documents `rupload.facebook.com`). The owner sets `INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_USER_ID` in the environment for `npm run reel:approve`, on the machine that already has the preview file.

For the approved review:

1. `GET /{ig-user-id}/content_publishing_limit`. If `quota_usage` has reached `config.quota_total`, refuse and leave the review unposted.
2. Build the caption: title, year if present, short take, full longer take, absolute permalink (`SITE_URL` + `BASE_PATH` + `reviews/<slug>/`). No added hashtags or @-mentions. If the caption is over 2200 characters, or has more than 30 hashtags or 20 @-mentions from the review text, refuse and name the review.
3. `POST /{ig-user-id}/media` with `media_type=REELS`, `upload_type=resumable`, `share_to_feed=true`, and the caption.
4. `POST` the MP4 bytes to `https://rupload.facebook.com/ig-api-upload/v27.0/{container-id}`.
5. Poll the container `status_code` until `FINISHED` or `ERROR`, with a timeout of a few minutes.
6. `POST /{ig-user-id}/media_publish` with the container id. On success, record the returned media id.

Log the review slug and Instagram's error message. Never log the token. A missing token, a rejected container, or a publish error leaves that slug out of the posts file. The preview file stays on disk so the owner can approve it again.

### 5. CI shape

`.github/workflows/deploy.yml` does not render or post Reels. A push to `main` and a pull request only build and deploy the site. The preview file stays in gitignored `out/`, so the Pages artifact never contains it.

### 6. Tests

- Unit-test the single longer-take card, hold times (a 12-word longer take holds at least 4.08 seconds; the short take holds at least 2 seconds), caption assembly, and the 2200-character refusal.
- Unit-test approval: missing preview, stale fingerprint, draft, already posted, and a matching preview of an older review.
- Render one short fixture and assert with ffprobe and the file atoms: 1080×1920, H.264, AAC, duration equal to the timeline, `ftyp` followed by `moov`. Assert the fingerprint file matches that review and that the render made no network call.
- Test approval against a fake `fetch`: missing token, `ERROR` status, quota exhausted, and a confirmed approval that writes only the media id.
- The existing page-weight check asserts `dist/` still has no Reel files. A test reads `deploy.yml` and asserts it has no Reel publish job.

## Risks / Trade-offs

- [Long-lived tokens expire, often around 60 days] → An auth error fails the approval, names the review, and does not mark it posted. The owner replaces `INSTAGRAM_ACCESS_TOKEN` and approves the same preview again.
- [Frame capture of a long review is slow] → The owner renders one named review when they want to watch it. Holds are a single frame with a duration (one per blink on the title card), so a 12-word hold is not 144 screenshots.
- [Instagram's daily quota is 100 posts] → Approval checks `content_publishing_limit` and refuses when the quota is used. The review stays eligible.
- [The posts file can fail to save after Instagram accepted the post] → The permalink scan on the next approval finds the existing caption and records that media id instead of posting again.
- [Effect CSS is written for a scrolling article] → The reel stage is its own document. If a seek does not match the on-site motion, adjust the stage stylesheet in this change; do not change the on-site 3-second reveal to fit the Reel.
- [`ffmpeg-static` binaries must exist for Windows and the Ubuntu runner] → Pin the package and fail the render with a clear message if the binary will not start.

## Migration Plan

1. The owner creates a Meta app with `instagram_content_publish`, connects their professional account, and sets `INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_USER_ID` in the environment they use for approval.
2. For each review they want on Instagram, they run `npm run reel -- <slug>`, watch `out/reels/<slug>.mp4`, then run `npm run reel:approve -- <slug>` and commit the updated posts file.
3. Rollback is stopping use of the approve command. Posted Instagram media stays up; this system does not delete posts. The posts file can remain.

## Open Questions

None. API field details that Meta renames are resolved against the pinned `v27.0` reference during implementation; they do not change eligibility, the movie, or the ledger.
