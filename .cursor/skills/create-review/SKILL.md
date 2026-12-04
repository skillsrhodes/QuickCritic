---
name: create-review
description: >-
  Create a published QuickCritic movie review Markdown file. Asks for title,
  review date, movie date, short take, long take, and optional reveal effect,
  then writes src/content/reviews/<slug>.md with draft set to false. Use when
  the user wants to write, add, post, or create a review.
---

# Create a review

Collect the fields below, then write one published review file. Do not start writing until every required field is known. If the user already supplied some, only ask for the rest.

## Ask for

1. **title** — movie title
2. **review date** — when this take was posted
3. **movie date** — when the movie came out
4. **short take** — fewer than 10 words
5. **long take** — the full review text, at most 1000 characters
6. **effect** — optional. List the options below and let them pick, skip, or say random.

Ask in that order. Use the user's wording. Do not invent a title, date, or take.

### Effect options

- `fade` — the whole paragraph fades in
- `dissolve` — letters materialize in random order
- `typewriter` — letters strike in one by one with a caret
- `blur-focus` — each word racks from blur to sharp
- `scatter` — letters fly in from scattered offsets
- `wave` — words rise in sequence

If they skip or say random, pick one of those six at random (equal chance) and write it on the file so it stays that effect.

## Then write the file

1. **Slug.** From the title: lowercase, spaces and punctuation to hyphens, collapse repeats, strip edges. Append `-<year>` when the year is known and is not already in the slug. Must match `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Path: `src/content/reviews/<slug>.md`.
2. **Collision.** If that file exists, stop and ask for a different slug or whether to replace it.
3. **Dates.** Review date → `date:` as `YYYY-MM-DD`. Movie date → `year:` as a four-digit year (take the year if they gave a full date).
4. **Title.** Quote it if it contains a colon.
5. **Checks.** Short take has 1–9 words. Long take is non-empty and ≤ 1000 characters (ignore Markdown and paragraph breaks). If either fails, say so and ask them to shorten it. Do not write the file.
6. **Write** `src/content/reviews/<slug>.md` with `draft: false` and an `effect:` line (chosen or random).

```markdown
---
title: The Thing
date: 2026-11-28
short: Paranoia, frozen solid, and still terrifying.
year: 1982
effect: scatter
draft: false
---
Paranoia, frozen solid. Carpenter turns a research station into a pressure cooker...
```

7. Tell them the path, the public URL (`/reviews/<slug>/`), which effect was used, and that it will show on the home page. Do not commit unless they ask.
