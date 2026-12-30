# Tasks

## 1. Reel timeline

- [x] 1.1 Add a timeline module that orders title (with year when present), short take, longer-take passages of at most 12 words, and a QuickCritic closing card with the absolute permalink; verify unit tests for a review with a year, a review without a year, and a 1000-character longer take whose passages contain every word
- [x] 1.2 Apply the review's named effect, or the slug default from `src/lib/effects.ts`, using effect duration and stagger without the 3-second page budget; hold the short take for at least 2 seconds and each passage for at least 0.4 seconds per word; verify unit tests for `typewriter`, a default-effect slug, a 12-word passage holding at least 4.8 seconds, and two builds of the same review sharing duration and scene order

## 2. Reel file

- [x] 2.1 Add a reel stage document outside `src/pages` that seeks to a playhead, uses the site's colors and Bebas Neue / Libre Baskerville, and loads the effect styles without the reduced-motion stylesheet; verify the file is absent from `dist/` after `npm run build`
- [x] 2.2 Add `ffmpeg-static`, gitignore `out/`, and `npm run reel -- <slug>` to capture the stage with Playwright at 1080×1920 and 30 fps and encode an H.264/AAC MP4 with a silent stereo track and the moov atom first; verify a short fixture via ffprobe and file atoms for dimensions, frame rate, codecs, duration matching the timeline, size under 300 MB, and duration between 3 seconds and 15 minutes
- [x] 2.3 Confirm a draft slug renders to `out/reels/<slug>.mp4` and that this command performs no network request; verify with a test that stubs network and asserts the file exists

## 3. Instagram publishing

- [x] 3.1 Add an empty `src/content/instagram-posts.json`; verify a unit test that the file contains no secrets or media ids
- [x] 3.2 Build captions from title, optional year, both takes, and the absolute permalink, refusing captions over 2200 characters or over 30 hashtags or 20 @-mentions; verify unit tests for a year, a missing year, and an over-long title that is refused with the review named
- [x] 3.3 Record a fingerprint beside each preview and allow approval only when the preview file exists, the fingerprint matches the current review, the review is not a draft, and the slug is not already posted; verify unit tests for a missing preview, a stale fingerprint, a draft, an already-posted review, and a matching preview of an older review
- [x] 3.4 Implement the pinned `v27.0` client: quota check, resumable Reel upload with `share_to_feed=true`, container polling, and `media_publish`, plus a scan of recent captions for the permalink; write `{ mediaId, postedAt }` only after confirmation, and never log the token; verify fake-`fetch` tests for missing token, quota exhausted, container `ERROR`, a confirmed approval, and a permalink already on the account
- [x] 3.5 Add `npm run reel:approve -- <slug>` and keep `npm run reel` from posting; verify the approve command uploads the existing fixture through the fake client, a missing preview exits before any request, and a draft exits with the review named and no request sent
- [x] 3.6 Document `npm run reel` and `npm run reel:approve`, the local environment variables, and that a push does not post, in `README.md`; verify the documented commands match `package.json` scripts and a unit test reads `.github/workflows/deploy.yml` and asserts it has no Reel publish job

## 4. Site integration

- [x] 4.1 Run `npm test` and `npm run build` and confirm the existing page-weight check still passes with no `.mp4` files under `dist/`

## 5. Longer take on one card

- [x] 5.1 Replace the 12-word passages with one card holding the whole longer take, entering within 3 seconds and sized to fit the frame; verify unit tests for a single card with every word, and a browser test that a 1000-character take fits for every effect

## 6. Splash sign, logo, and tagline

- [x] 6.1 Show the title in the site's blinking "Now Showing" sign, with a small gold QuickCritic name and tagline near the bottom of the title card; verify a browser test that they appear only there and clear a long title

## Workflow follow-up

- Archive the change after the owner has reviewed the plan and the implementation is in place.
