# Spec Delta

## Purpose

Posts a review's Reel to the owner's Instagram professional account only after the owner approves a matching local preview, without storing secrets in the repo or tying the website deploy to Instagram.

## ADDED Requirements

### Requirement: Approval posts the local preview
A Reel SHALL be posted only when the owner approves a local preview for that review. Approval SHALL upload that preview file. The caption SHALL contain the movie title, the release year when the review has one, the short take, the full longer take, and the review's absolute permalink on the published site. Approval MUST refuse when the preview file is missing.

#### Scenario: Approve without a preview
- **WHEN** the owner approves a review that has no local preview file
- **THEN** nothing is posted and the failure tells the owner to generate a preview first

#### Scenario: Approve a current preview
- **WHEN** the owner approves a non-draft review whose local preview matches the current review and the review has not been posted
- **THEN** that preview file is uploaded and the caption contains the title, both takes, and the absolute permalink

#### Scenario: Year in the caption
- **WHEN** the approved review has a release year
- **THEN** the caption includes that year

#### Scenario: Older review
- **WHEN** the owner generates a preview for a non-draft review that already existed and then approves that preview
- **THEN** that preview is posted

### Requirement: Preview matches the current review
Approval MUST refuse when the review's title, release year, short take, longer take, or reveal effect differs from the fingerprint stored with the preview.

#### Scenario: Edited after preview
- **WHEN** the owner edits a review after generating its preview and then approves it
- **THEN** nothing is posted and the failure tells the owner to generate a new preview

### Requirement: Unattended runs do not post
A push to the default branch, a pull request, and the website deploy MUST NOT post a Reel.

#### Scenario: New review on the default branch
- **WHEN** a new non-draft review is pushed to the default branch
- **THEN** no Reel is sent to Instagram

#### Scenario: Review added on a pull request
- **WHEN** a pull request adds a non-draft review
- **THEN** no Reel is sent to Instagram

### Requirement: Scheduled approval
The owner MAY approve a list of previews in advance, each with a local posting time, by turning on scheduled posting on their own machine. A scheduled post SHALL be subject to every check that applies to a single approval. Each scheduled run SHALL post at most one Reel.

#### Scenario: Several posts are overdue
- **WHEN** scheduled posting runs after several posting times have passed
- **THEN** one Reel is posted and the others wait for later runs

#### Scenario: Scheduled review edited after its preview
- **WHEN** a scheduled review was edited after its preview was generated
- **THEN** that review is not posted and the next due review is posted instead

### Requirement: Drafts are never posted
A review marked as a draft MUST NOT be posted to Instagram, including when the owner approves it. A draft MAY still be rendered as a local preview.

#### Scenario: Approved draft
- **WHEN** the owner approves a review that is a draft
- **THEN** nothing is posted and the failure names the review as a draft

### Requirement: One post per review
Each review SHALL be posted at most once. A later edit to a posted review MUST NOT publish another Reel. An edit made before the first successful post SHALL be included when the owner generates a new preview and approves it.

#### Scenario: Edit after posting
- **WHEN** a review that was already posted is edited and the owner approves a preview of it
- **THEN** no additional Reel is posted

#### Scenario: Edit before posting
- **WHEN** a review that has not been posted is edited, a new preview is generated, and the owner approves that preview
- **THEN** the posted Reel and caption use the edited text

### Requirement: Reel shared to the feed
The post SHALL be created as an Instagram Reel with feed sharing enabled, so the movie is eligible to appear in both the feed and Reels.

#### Scenario: Published media type
- **WHEN** a Reel is posted
- **THEN** Instagram receives it as a Reel with feed sharing enabled

### Requirement: Caption limits
The caption SHALL be at most 2200 characters and SHALL contain at most 30 hashtags and 20 @-mentions. When the caption would exceed any of those limits, the Reel MUST NOT be posted.

#### Scenario: Caption too long
- **WHEN** the title, year, both takes, and permalink together exceed 2200 characters
- **THEN** the Reel is not posted and the failure names the review

### Requirement: Credentials stay out of the repo
The Instagram access token and account id MUST be supplied from the environment. They MUST NOT be written into the repository, the Reel file, the caption, the posted-review record, or logs. When either value is missing, approval MUST NOT post and MUST name the missing value without printing a secret.

#### Scenario: Missing token
- **WHEN** the owner approves a preview without an access token
- **THEN** nothing is posted and the failure names the missing token without including a secret

### Requirement: Website deploy is independent
Failure to render or approve a Reel MUST NOT block or roll back the website deploy, and MUST NOT record the review as posted.

#### Scenario: Instagram rejects the Reel
- **WHEN** Instagram rejects a Reel during an approval
- **THEN** the website remains deployed, the review is not recorded as posted, and the failure names the review

### Requirement: Retry after a failed post
A review that failed before Instagram confirmed the post SHALL stay eligible for a later approval of the same preview. Once Instagram confirms the post, the system SHALL record that review as posted, including Instagram's media id, and a later approval MUST skip it.

#### Scenario: Retry
- **WHEN** a post fails before Instagram confirms it and the owner approves the same preview again
- **THEN** the system tries that review again

#### Scenario: Confirmed post
- **WHEN** Instagram confirms a post
- **THEN** the review is recorded as posted with Instagram's media id and a later approval does not post it again

### Requirement: Publishing quota
When the account's publishing quota is exhausted, approval MUST NOT post and MUST leave the review eligible.

#### Scenario: Quota exhausted
- **WHEN** Instagram reports that the account's publishing quota is exhausted during an approval
- **THEN** the Reel is not posted and the review stays eligible

### Requirement: Movie need not be on the website
Posting SHALL upload the preview file itself. The published website does not have to host the video file.

#### Scenario: Upload without a public video URL
- **WHEN** a Reel is posted
- **THEN** the preview's movie bytes are uploaded to Instagram and the website output still contains no Reel file
