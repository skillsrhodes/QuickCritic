# Spec Delta

## Purpose

Defines the site-wide shell that every page shares: a mobile-first responsive layout, an expressive animated visual style, and the accessibility and performance baselines that style must not compromise.

## ADDED Requirements

### Requirement: Mobile-first responsive layout
Every page SHALL render without horizontal scrolling, clipped content, or overlapping elements at viewport widths from 320px to 1920px, adapting its layout for phone, tablet, and desktop widths.

#### Scenario: Small phone
- **WHEN** any page is viewed at a width of 320px
- **THEN** all content is readable and reachable without horizontal scrolling

#### Scenario: Desktop
- **WHEN** any page is viewed at a width of 1440px
- **THEN** content is laid out to use the extra width while keeping review text at a comfortable line length

### Requirement: Touch-friendly controls
Interactive elements SHALL have touch targets of at least 44 by 44 CSS pixels and MUST NOT rely on hover alone to reveal information or actions.

#### Scenario: Tapping on a phone
- **WHEN** a reader on a touch device uses the share, replay, or navigation controls
- **THEN** each control can be activated by a single tap without a hover state

### Requirement: Expressive animated styling
The site SHALL have a distinctive visual identity that uses CSS animation beyond the review reveal, including entrance motion for index entries, animated hover/focus feedback on interactive elements, and an animated transition when navigating between the index and a review where the browser supports it.

#### Scenario: Index entrance
- **WHEN** a reader loads the home page
- **THEN** index entries animate into place in a staggered sequence

#### Scenario: Navigating to a review
- **WHEN** a reader opens a review from the index in a browser that supports page transitions
- **THEN** the change of page is animated rather than an abrupt swap

#### Scenario: Browser without transition support
- **WHEN** the same navigation happens in a browser without page transition support
- **THEN** the review page loads normally with no errors

### Requirement: Site-wide reduced motion
When the reader's system requests reduced motion, all decorative and transitional animations across the site SHALL be removed or reduced to brief opacity changes.

#### Scenario: Reduced motion on the index
- **WHEN** a reader with reduced motion enabled loads the home page
- **THEN** index entries appear without sliding, scaling, or bouncing

### Requirement: Readable contrast and focus
Text and essential UI SHALL meet WCAG 2.1 AA color contrast, and every interactive element MUST show a clearly visible keyboard focus indicator.

#### Scenario: Keyboard navigation
- **WHEN** a reader navigates the site using only the Tab key
- **THEN** each focused link or control is visibly highlighted

### Requirement: Lightweight pages
Pages SHALL be fast on mobile networks: a review page's total transferred size, excluding any fonts, MUST stay under 150 KB, and core content MUST render without waiting for scripts.

#### Scenario: Review page weight
- **WHEN** a review page is loaded with an empty cache
- **THEN** the transferred HTML, CSS, JavaScript, and images (excluding fonts) total less than 150 KB
