# Spec Delta

## Purpose

Defines how the site is built into static files and published, so new reviews go live on GitHub Pages automatically and the same output can be hosted on any lightweight Windows or Linux web server.

## ADDED Requirements

### Requirement: Static build output
Building the site SHALL produce a self-contained folder of static files (HTML, CSS, JavaScript, and assets) that requires no server-side runtime, database, or rewrite rules to serve every page.

#### Scenario: Serving from a plain web server
- **WHEN** the build output folder is served by a basic static file server such as nginx, IIS, or Python's built-in HTTP server
- **THEN** the index and every review page, including direct review URLs, work as on GitHub Pages

### Requirement: Portable not-found page
The build output SHALL include the not-found page as a standalone `404.html` at the output root, and the project MUST document how to set it as the error page for nginx and IIS.

#### Scenario: Not-found on a configured server
- **WHEN** nginx or IIS is configured as documented and a reader requests an unknown URL
- **THEN** the styled not-found page is shown

### Requirement: Configurable base path
The site SHALL support being hosted at a domain root or under a sub-path (such as a GitHub Pages project path) through build configuration, and all internal links, assets, and direct review URLs MUST resolve correctly in either case.

#### Scenario: Hosted under a project path
- **WHEN** the site is built for the base path `/QuickCritic/`
- **THEN** a review is reachable at `/QuickCritic/reviews/<slug>/` and all its assets load

#### Scenario: Hosted at a domain root
- **WHEN** the site is built for the base path `/`
- **THEN** a review is reachable at `/reviews/<slug>/` and all its assets load

### Requirement: Automatic GitHub Pages deployment
Pushing to the default branch SHALL automatically build and deploy the site to GitHub Pages. A failed build, including content validation errors, MUST NOT replace the currently published site.

#### Scenario: Publishing a new review
- **WHEN** the owner pushes a commit adding a valid review file to the default branch
- **THEN** the review is live on the GitHub Pages site once the deployment workflow finishes

#### Scenario: Invalid review pushed
- **WHEN** the owner pushes a review file that fails validation
- **THEN** the deployment workflow fails, reports the validation error, and the previously published site stays live

### Requirement: Local preview
The owner SHALL be able to build and preview the site locally on Windows or Linux with a single documented command, including draft reviews when explicitly requested.

#### Scenario: Previewing a draft
- **WHEN** the owner runs the documented preview command with drafts enabled
- **THEN** draft reviews are visible locally and are visibly marked as drafts
