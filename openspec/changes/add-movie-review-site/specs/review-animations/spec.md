# Spec Delta

## Purpose

Defines how a review's short text is revealed with an expressive animation: which effects exist, how a review picks one, and how the reveal stays readable and accessible.

## ADDED Requirements

### Requirement: Reveal effect catalog
The site SHALL provide a named catalog of at least six distinct text reveal effects. The initial catalog SHALL include `fade`, `dissolve`, `typewriter`, `blur-focus`, `scatter` (letters fly in and assemble), and `wave` (words rise in sequence).

#### Scenario: Catalog available
- **WHEN** a review selects any effect name from the catalog
- **THEN** its text is revealed using that effect

### Requirement: Per-review effect selection
A review SHALL be able to name a reveal effect from the catalog. The build MUST fail, naming the file and listing valid effect names, when a review names an effect that does not exist.

#### Scenario: Chosen effect
- **WHEN** a review names the `typewriter` effect
- **THEN** that review's text is revealed with the typewriter effect

#### Scenario: Unknown effect
- **WHEN** a review names an effect called `explode` that is not in the catalog
- **THEN** the build fails, naming the file and listing the valid effects

### Requirement: Default effect assignment
When a review does not name an effect, the site SHALL assign one from the catalog deterministically based on the review's slug, so the same review always uses the same effect and different reviews vary.

#### Scenario: Stable default
- **WHEN** a review without a chosen effect is viewed on two separate visits or after a rebuild
- **THEN** the same effect is used both times

### Requirement: Reveal timing
The reveal SHALL start when the review text first enters the viewport and SHALL complete within 3 seconds for a review of the maximum allowed length. After the reveal completes, the text MUST remain fully visible and static.

#### Scenario: Review on the review page
- **WHEN** a reader opens a review page
- **THEN** the reveal plays once and the full text is readable within 3 seconds

#### Scenario: Review below the fold
- **WHEN** a review's text is initially off-screen and the reader scrolls it into view
- **THEN** the reveal starts at that moment rather than on page load

### Requirement: Replay reveal
The review page SHALL provide a control that replays the reveal animation.

#### Scenario: Replay
- **WHEN** a reader activates the replay control after the reveal has finished
- **THEN** the text animation plays again from the beginning

### Requirement: Text remains accessible during animation
The full review text MUST be present in the page as readable text at all times, so that screen readers, search engines, link previews, and copy/paste get the complete review regardless of animation state, and splitting text into letters or words MUST NOT cause assistive technology to read it letter by letter.

#### Scenario: Screen reader
- **WHEN** a screen reader reads a review whose text uses the `scatter` effect
- **THEN** the review is announced as normal words and sentences

### Requirement: Reduced motion respected
When the reader's system requests reduced motion, the site SHALL replace movement-based reveals with an instant display or a brief opacity-only fade.

#### Scenario: Reduced motion preference
- **WHEN** a reader with reduced motion enabled opens a review using the `scatter` effect
- **THEN** the text appears without letters moving across the screen

### Requirement: Works without JavaScript
If scripting is unavailable or fails, review text MUST still be fully visible.

#### Scenario: Scripts disabled
- **WHEN** a reader opens a review page with JavaScript disabled
- **THEN** the full review text is visible
