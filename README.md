# QuickCritic

Quick, short movie reviews with expressive CSS reveal animations. Every review has its own
direct link at `/reviews/<slug>/`.

The site is a static [Astro](https://astro.build) build: plain HTML, CSS, and a little
JavaScript that any web server can host. It deploys to GitHub Pages automatically.

## Writing a review

Each review is one Markdown file in `src/content/reviews/`. The file name becomes the review's
URL, so `the-thing-1982.md` is published at `/reviews/the-thing-1982/`. Copy
`src/content/reviews/new-review.md` to start a new one: it is a draft with empty placeholders.
Rename the copy to the movie slug before filling it in.

```markdown
---
title: The Thing
date: 2026-11-28
short: Paranoia, frozen solid, and still terrifying.
year: 1982
effect: scatter
---
Paranoia, frozen solid. Carpenter turns a research station into a pressure cooker...
```

| Field    | Required | Notes |
|----------|----------|-------|
| `title`  | yes      | Movie title. Quote it if it contains a colon. |
| `date`   | yes      | Post date, `YYYY-MM-DD`. The home page lists newest first. |
| `short`  | yes      | The short take shown on the home page and the review page, fewer than 10 words. The text below the `---` is the longer take. |
| `year`   | no       | Release year, four digits. |
| `effect` | no       | Reveal animation: `fade`, `dissolve`, `typewriter`, `blur-focus`, `scatter`, or `wave`. If omitted, one is picked from the file name and stays the same on every build. |
| `draft`  | no       | `true` keeps the review off the published site. |

Rules the build enforces (it stops with a message naming the file and the problem):

- File names use only lowercase letters, digits, and hyphens, and must be unique.
- The review text below the `---` is required and at most **1000 characters**, not counting
  Markdown formatting or paragraph breaks.
- Blank lines start a new paragraph. Other Markdown (bold, links) is shown as plain text.

Once the file is committed and pushed to `main`, the site rebuilds and the review goes live.
Pushing does not post the review to Instagram.

## Instagram Reels

A review can be turned into a vertical Reel on your machine, watched, and then uploaded.

```sh
npm run reel -- the-thing-1982
npm run reel:approve -- the-thing-1982
```

`npm run reel` writes `out/reels/<slug>.mp4` and prints that path. Drafts can be previewed. Nothing is uploaded.

`npm run reel:approve` uploads that preview. It refuses a draft, a missing preview, and a preview made before the review was edited. Set these environment variables first:

- `INSTAGRAM_ACCESS_TOKEN` — a long-lived token for your Instagram professional account
- `INSTAGRAM_USER_ID` — that account's Instagram user id

The closing card and the caption link to `https://quick-critic.com/reviews/<slug>/`. Set `SITE_URL` and `BASE_PATH` to link somewhere else. After a post succeeds, commit `src/content/instagram-posts.json` so the same review is not posted again. A push to `main` still only deploys the website; it does not post.

### Posting on a schedule (Windows)

`src/content/instagram-schedule.json` lists which review posts when, in local time. Edit it to change
the order or times. Put `INSTAGRAM_ACCESS_TOKEN=...` and `INSTAGRAM_USER_ID=...` in a `.env` file in
this folder (gitignored), then:

```powershell
npm run reel:schedule:check                                                    # lists the schedule and problems; never posts
powershell -ExecutionPolicy Bypass -File scripts/reel-schedule-task.ps1 on     # start posting
powershell -ExecutionPolicy Bypass -File scripts/reel-schedule-task.ps1 off    # stop posting
```

Turning it on approves every preview on the schedule. Windows then checks hourly from 9:00 to 21:00 and
posts at most one due Reel each time, so missed posts catch up an hour apart. The computer must be on
or asleep, and you must be signed in. Drafts, already posted reviews, and reviews edited since their
preview are skipped. Results are in `out/reel-schedule.log`. Commit `instagram-posts.json` now and then.

## Working locally

You need Node.js 26 (see `.nvmrc`).

```sh
npm install
npm run dev          # http://localhost:4321/QuickCritic/ — reloads as you edit
npm run dev:drafts   # same, but draft reviews are shown (marked "Draft")
```

Other commands:

| Command | What it does |
|---------|--------------|
| `npm run build` | Builds the site into `dist/`. Fails if any review file is invalid. |
| `npm run preview` | Serves the last build locally. |
| `npm test` | Unit tests. |
| `npm run test:e2e` | Builds test variants and runs browser tests (first run `npx playwright install chromium`). |
| `npm run check:size` | Checks each review page stays under 150 KB, fonts excluded. Run after `npm run build`. |

## Publishing on GitHub Pages

1. In the repository on GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`. The **Build and deploy** workflow runs the tests, builds the site, and deploys it.
   If anything fails, including an invalid review file, nothing is deployed and the current site
   stays live.

The workflow reads the site's address from GitHub, so it works for both the default
`https://<user>.github.io/QuickCritic/` address and a custom domain.

## Hosting on your own server

The build is plain static files, so any web server works. Choose the address the site will live
at when you build:

- `BASE_PATH`: the path the site is served under. Use `/` for the root of a domain. Defaults to
  `/QuickCritic/`.
- `SITE_URL`: the scheme and host, used for share links and link previews.

PowerShell (Windows):

```powershell
$env:BASE_PATH = '/'; $env:SITE_URL = 'https://reviews.example.com'; npm run build
```

Bash (Linux/macOS):

```sh
BASE_PATH=/ SITE_URL=https://reviews.example.com npm run build
```

In Git Bash on Windows, prefix the command with `MSYS_NO_PATHCONV=1` so `/` isn't rewritten into a
Windows path.

Then copy the contents of `dist/` to the server. Review pages are folders with an `index.html`
inside, so direct links like `/reviews/the-thing-1982/` work without rewrite rules. Point the
server's "not found" page at `404.html` to get the styled error page.

### nginx

```nginx
server {
    listen 80;
    server_name reviews.example.com;
    root /var/www/quickcritic;    # the contents of dist/
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    error_page 404 /404.html;
}
```

### IIS

Create a site whose physical path is the copied `dist/` folder and add this `web.config` next to
`index.html`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <defaultDocument>
      <files>
        <clear />
        <add value="index.html" />
      </files>
    </defaultDocument>
    <httpErrors errorMode="Custom" existingResponse="Replace">
      <remove statusCode="404" />
      <error statusCode="404" path="/404.html" responseMode="ExecuteURL" />
    </httpErrors>
    <staticContent>
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>
  </system.webServer>
</configuration>
```

If the site is served under a sub-path instead of a domain root, build with that `BASE_PATH` and
use the same prefix for the 404 page (for example `/QuickCritic/404.html`).
