# Proposal

## Why

Reviews live on the site as a short take and a longer take, and the owner wants those same words on Instagram as a movie they can post, in the site's voice, without uploading by hand.

## What Changes

- Turn each eligible review into one vertical 9:16 Reel: the movie title, the short take as the hook, the longer take paced so it can be read, and a closing card.
- Use the site's color and type, and the review's own reveal effect. Reel timing is for reading on a phone; it is separate from the on-site reveal, which finishes within 3 seconds.
- Write the movie as an MP4 that meets Instagram's Reel file rules, and keep it out of the published website so page weight does not change.
- The owner generates that Reel locally and watches the file before anything is uploaded. Approving a preview uploads that same file to the owner's Instagram professional account through the Content Publishing API, so it can appear in the feed and in Reels. The caption carries the title, year when present, both takes, and the review's permalink.
- A push to the default branch, a pull request, and the website deploy do not post. Drafts can be previewed and cannot be approved. If the review changes after the preview, the owner generates it again before approving.
- Post a given review at most once. Editing a review that was already posted does not publish another Reel.
- Keep Instagram credentials out of the repository. A failed Instagram post does not block or roll back the website deploy.

## Capabilities

### New Capabilities
- `review-reels`: How a review becomes one vertical Reel movie — structure, pacing, visual language, file rules, and where the file is produced.
- `instagram-publishing`: When a local preview may be approved and uploaded — a matching preview is required, drafts cannot be approved, one post per review, credentials, and isolation from the site deploy.

### Modified Capabilities
<!-- None. The main spec inventory is empty; review authoring, pages, and site publishing stay as they are. -->

## Impact

- New local commands to render a preview and to approve that file for upload. The GitHub Pages workflow is unchanged and does not post.
- New encoder dependency for H.264/AAC output. Playwright is already in the repo and can drive the picture.
- Instagram access token and account id come from the owner's environment. No login UI on the site; this is a single owner account.
- A record of what has been posted, so a second approval does not double-post. That record must not contain secrets. The owner commits it after a successful approval.
- No change to the review file format, draft rules, or the published site's page-weight budget.
- Depends on an Instagram professional account and Meta's publishing limits (caption length, video duration and size, and the account's daily publish quota).
