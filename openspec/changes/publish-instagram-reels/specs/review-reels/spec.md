# Spec Delta

## Purpose

Turns one review's title, short take, and longer take into a single vertical Reel movie in the site's visual voice, as a file the owner can post.

## ADDED Requirements

### Requirement: One Reel per review
Rendering a review SHALL produce one movie that plays, in order, the movie title, the short take, the longer take, and a closing card. The title card SHALL show the title inside the site's "Now Showing" sign with blinking bulbs, and SHALL also show the QuickCritic name in gold and the tagline "Small Takes on the Big Screen" in the site's tagline style, both smaller than the title and below it. The closing card SHALL name QuickCritic and show the review's permalink. When the review has a release year, the title portion SHALL include that year.

#### Scenario: Review with a year
- **WHEN** a review with a title, release year, short take, and longer take is rendered
- **THEN** the movie shows the title and year, then the short take, then the longer take, then a closing card naming QuickCritic and the review's permalink

#### Scenario: Review without a year
- **WHEN** a review with no release year is rendered
- **THEN** the movie shows the title without a year and still includes the short take, the longer take, and the closing card

### Requirement: Full text of both takes
The movie SHALL show every word of the short take and every word of the longer take. It MUST NOT omit, summarize, or truncate either take.

#### Scenario: Maximum-length longer take
- **WHEN** a review whose longer take is 1000 characters is rendered
- **THEN** every word of that longer take appears in the movie

### Requirement: Longer take on one card
The whole longer take SHALL be shown together on a single card, keeping its paragraph breaks. It MUST NOT be split across cards. The type SHALL shrink as needed so the whole take fits inside the frame.

#### Scenario: Several sentences
- **WHEN** a review whose longer take has several sentences is rendered
- **THEN** all of those sentences are visible together on one card

#### Scenario: Longest take fits
- **WHEN** a review whose longer take is 1000 characters is rendered
- **THEN** the whole take is visible inside the frame at once

### Requirement: Vertical frame
The movie SHALL be a 9:16 picture, 1080 pixels wide and 1920 pixels tall, at 30 frames per second.

#### Scenario: Frame size
- **WHEN** a Reel is rendered
- **THEN** the picture is 1080 by 1920 pixels at 30 frames per second

### Requirement: Reading pace
After the short take has finished entering, it SHALL stay fully visible for at least 2 seconds. The longer take SHALL finish entering within 3 seconds, and SHALL then stay fully visible for at least 0.34 seconds per word. The site's 3-second on-page reveal limit MUST NOT shorten the short take's entrance or either hold.

#### Scenario: Short take hold
- **WHEN** the short take has finished entering
- **THEN** it remains fully visible for at least 2 seconds before the movie moves on

#### Scenario: Longer take hold
- **WHEN** a longer take of 12 words has finished entering
- **THEN** it remains fully visible for at least 4.08 seconds before the movie moves on

### Requirement: Site visual language
The movie SHALL use the site's dark background, cream text, and gold, pink, and teal accents, the site's display typeface for the title and short take, and the site's credit typeface for the longer take. The short take and the longer take SHALL enter with the review's reveal effect. When the review names no effect, the movie SHALL use the same default effect the site assigns from that review's slug.

#### Scenario: Named effect
- **WHEN** a review names the typewriter effect
- **THEN** the short take and the longer take enter with the typewriter effect

#### Scenario: Default effect
- **WHEN** a review names no effect
- **THEN** the movie uses the same default effect the site assigns to that review's slug

### Requirement: Instagram Reel file
The rendered file SHALL be an MP4 with H.264 or HEVC progressive video, 4:2:0 chroma, no edit list, and the moov atom before the media data. It SHALL include an AAC audio track of one or two channels that contains no third-party music. Its duration SHALL be at least 3 seconds and at most 15 minutes, and its size SHALL be at most 300 MB.

#### Scenario: Postable file
- **WHEN** a Reel file is produced
- **THEN** it is an MP4 meeting those video, audio, duration, and size rules, with the moov atom at the front of the file

### Requirement: Render without posting
The owner SHALL be able to render a Reel for one review, including a draft, without sending anything to Instagram. The render SHALL record a fingerprint of the title, release year, short take, longer take, and reveal effect with the movie file.

#### Scenario: Local render
- **WHEN** the owner renders a Reel for one review and does not ask to publish it
- **THEN** the MP4 and its fingerprint are written for the owner and no request is sent to Instagram

### Requirement: Reels stay off the website
Reel files MUST NOT be part of the published website output.

#### Scenario: Site build
- **WHEN** the site is built for publishing
- **THEN** the published output contains no Reel video files

### Requirement: Stable scene structure
Rendering the same review twice SHALL produce movies with the same duration, dimensions, and scene order.

#### Scenario: Second render
- **WHEN** the same review is rendered twice without content changes
- **THEN** both movies have the same duration, dimensions, and scene order
