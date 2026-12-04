# Spec Delta

## Purpose

Defines the pages readers use to browse and open reviews: the review index and a dedicated, directly linkable page for every published review.

## ADDED Requirements

### Requirement: Review index
The home page SHALL list every published review, newest post date first, showing the movie title, release year when present, the post date, and the review's short take. Each entry MUST link to that review's page, where the longer take is shown.

#### Scenario: Index ordering
- **WHEN** reviews dated 2026-11-01, 2026-12-01, and 2026-10-15 are published
- **THEN** the index lists them in the order 2026-12-01, 2026-11-01, 2026-10-15

#### Scenario: Index entry links to review
- **WHEN** a reader selects an entry on the index
- **THEN** the reader is taken to that review's page

#### Scenario: Index entry shows the short take
- **WHEN** a reader views the index
- **THEN** each entry shows its short take

### Requirement: Empty index
When there are no published reviews, the home page SHALL display a friendly message instead of an empty list.

#### Scenario: No reviews yet
- **WHEN** the site is built with no published reviews
- **THEN** the home page shows a message indicating that reviews are coming soon

### Requirement: Individual review page
Every published review SHALL have its own page showing the movie title, release year when present, the post date, the short take, and the full review text with its reveal animation, plus a link back to the index.

#### Scenario: Viewing a review
- **WHEN** a reader opens a review's page
- **THEN** the page shows that review's details, short take, and longer take, and a link back to the index

### Requirement: Stable direct links
Each review page SHALL be reachable at a stable URL of the form `<site base>/reviews/<slug>/`, which MUST load the review directly when opened from a fresh browser session, a bookmark, or an external link. The URL MUST NOT change when other reviews are added, edited, or removed.

#### Scenario: Opening a shared link
- **WHEN** a reader with no prior visit opens `<site base>/reviews/the-thing-1982/` from a message
- **THEN** the review for `the-thing-1982` loads directly without visiting the home page first

#### Scenario: Link survives new posts
- **WHEN** a new review is published after a link to `the-thing-1982` was shared
- **THEN** the shared link still opens the same review

### Requirement: Share link affordance
Each review page SHALL offer a control that shares or copies the page's direct link, using the device's native share sheet when available and copying to the clipboard otherwise, with visible confirmation.

#### Scenario: Copy link on desktop
- **WHEN** a reader on a browser without native sharing activates the share control
- **THEN** the review's direct URL is copied to the clipboard and a confirmation is shown

#### Scenario: Native share on mobile
- **WHEN** a reader on a device with native sharing activates the share control
- **THEN** the device share sheet opens prefilled with the review's title and direct URL

### Requirement: Link preview metadata
Each review page SHALL include page title, description, and Open Graph/Twitter card metadata derived from the review, so that pasting the link into messaging or social apps produces a preview with the movie title and review text.

#### Scenario: Pasting a link
- **WHEN** a review URL is inspected for preview metadata
- **THEN** it provides a title containing the movie title and a description containing the review text

### Requirement: Not-found page
Requests for URLs that do not match a published page SHALL show a styled not-found page that links back to the index.

#### Scenario: Unknown review slug
- **WHEN** a reader opens `<site base>/reviews/does-not-exist/`
- **THEN** the not-found page is shown with a link to the index
