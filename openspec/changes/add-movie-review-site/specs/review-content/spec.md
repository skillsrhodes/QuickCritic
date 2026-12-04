# Spec Delta

## Purpose

Defines how the site owner authors movie reviews as plain files in the repository, which fields a review carries, and how invalid or unfinished reviews are kept off the published site.

## ADDED Requirements

### Requirement: One file per review
Each review SHALL be authored as a single text file in a dedicated reviews folder in the repository, containing structured metadata followed by the review text. Adding, editing, or deleting that file SHALL be the only step needed to change the review on the next build.

#### Scenario: Adding a review
- **WHEN** the owner adds a new valid review file to the reviews folder and the site is built
- **THEN** the review appears on the published site with no other file changes required

#### Scenario: Removing a review
- **WHEN** the owner deletes a review file and the site is built
- **THEN** the review no longer appears in the index and its page is no longer published

### Requirement: Required review fields
A review SHALL include a movie title, a post date, a short take, and the review text. The build MUST fail with a message naming the file and the missing field when any required field is absent or empty.

#### Scenario: Missing title
- **WHEN** a review file has no movie title and the site is built
- **THEN** the build fails and reports the file name and that the title is missing

#### Scenario: Complete review
- **WHEN** a review file has a title, a valid post date, a short take, and non-empty review text
- **THEN** the build accepts it

### Requirement: Short take length limit
The short take SHALL be a one-line summary of fewer than 10 words. The build MUST fail when a short take has 10 or more words, reporting the file name and the actual word count.

#### Scenario: Short take too long
- **WHEN** a review's short take has 12 words
- **THEN** the build fails and reports the file name and the count of 12 words against the limit

#### Scenario: Short take within the limit
- **WHEN** a review's short take has 9 words
- **THEN** the build accepts it

### Requirement: Optional review fields
A review MAY include the movie's release year and a chosen reveal animation. When present, the release year MUST be a four-digit year; otherwise the build MUST fail naming the file and field.

#### Scenario: Optional fields omitted
- **WHEN** a review file omits year and animation
- **THEN** the build accepts it and the review is displayed without those details

### Requirement: Short review length limit
The review text SHALL be short: the build MUST fail when a review's text exceeds 1000 characters, reporting the file name and the actual length.

#### Scenario: Review too long
- **WHEN** a review's text is 1312 characters long
- **THEN** the build fails and reports the file name and the length 1312 against the limit of 1000

#### Scenario: Review at the limit
- **WHEN** a review's text is exactly 1000 characters long
- **THEN** the build accepts it

### Requirement: Drafts are not published
A review SHALL be markable as a draft. Draft reviews MUST NOT appear in the index, MUST NOT have a published page, and MUST NOT appear in any feed or sitemap of the published site.

#### Scenario: Draft review
- **WHEN** a review file is marked as a draft and the site is built for publishing
- **THEN** the review is absent from the index and its URL returns the not-found page

### Requirement: Stable review identifier
Each review SHALL have a URL-safe identifier (slug) derived from its file name, made of lowercase letters, digits, and hyphens. The build MUST fail if two reviews resolve to the same slug.

#### Scenario: Slug from file name
- **WHEN** a review file is named `the-thing-1982`
- **THEN** the review's slug is `the-thing-1982`

#### Scenario: Duplicate slug
- **WHEN** two review files resolve to the same slug
- **THEN** the build fails and names both files
