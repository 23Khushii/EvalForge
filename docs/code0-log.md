# Code0 Development Log

## Activity 1 — Codebase and Architecture Analysis

### Objective
Understand the application architecture, evaluation workflow,
data flow and potential implementation issues.

### How I used Code0
Used the Code0 VS Code extension with Codex as the AI provider
to analyse the MERN repository, trace API interactions, examine
scoring logic and identify potential bugs.

### Findings
- MongoDB port inconsistency between Docker Compose and
  backend defaults.
- Existing ratings can remain after editing model responses.
- Potential CSV import and export consistency issues.
- Opportunities to improve validation and test coverage.

### Independent Verification
Compared Code0's findings against the Docker configuration
and existing automated test results.

Code0 did not identify an explicitly deprecated API.
However, running the MongoDB integration tests revealed
a Mongoose deprecation warning involving the new option
in findOneAndUpdate().

All nine existing automated tests passed.

### Outcome
Prioritised configuration consistency, evaluation integrity,
dependency compatibility and additional regression testing
for subsequent development activities.

## Activity 2 — Database Configuration and Deprecation Fix

### Objective
Resolve MongoDB connection configuration inconsistencies
and eliminate a Mongoose deprecation warning.

### How I used Code0
Asked Code0 to investigate both issues, identify their
root causes and propose a minimal implementation plan.
After reviewing the plan, I approved the changes.

### Changes Implemented
- Aligned the backend MongoDB connection defaults with
  Docker's host port 27018.
- Updated the environment template and setup documentation.
- Replaced the deprecated new: true option with
  returnDocument: 'after'.
- Preserved validation and optimistic concurrency control.

### Independent Verification
Code0 encountered a MongoDB connection timeout during
integration testing and could not access the Docker API.

I independently checked the running MongoDB container
using Docker Compose and executed the complete test suite
from my local PowerShell terminal.

Results:
- 9 tests passed.
- 0 failed.
- 0 skipped.
- Mongoose deprecation warning resolved.
- Stale update and delete protection verified.

### Outcome
Database configuration is consistent with the Docker setup,
and the deprecated Mongoose option has been replaced
without introducing regressions in the tested workflows.

## Activity 3 — Preventing Stale Evaluations

### Objective
Ensure that modifying an evaluated model response does
not retain ratings associated with its previous content.

### Bug Reproduction
Changed Orion's response from "250 minutes" to
"150 minutes" for a time-conversion question.

The corrected response incorrectly retained its previous
score of 2.1/5, failure category and reviewer notes.

### How I used Code0
Used Code0 to investigate the frontend and backend
update workflows, evaluate implementation alternatives
and develop evaluation invalidation logic with
regression tests.

Reviewed and approved a save-then-review approach.

### Implementation
- Invalidate evaluations when response content changes.
- Preserve unaffected model evaluations.
- Ignore surrounding whitespace changes.
- Warn reviewers before discarding evaluation data.
- Enforce evaluation integrity on the backend.
- Preserve optimistic concurrency protection.

### Independent Verification
The generated regression test initially failed because
its filter input omitted the search property.

I corrected the test input to match the frontend filter
structure and strengthened the test by assigning distinct
ratings to the model responses.

I independently executed the automated test suite,
production build and browser-based verification.

### Results
- 11 automated tests passed with zero failures.
- Production build completed successfully.
- Edited response returned to Pending status.
- Unaffected model evaluations remained unchanged.
- Pending reviews increased from 2 to 3.
- Flagged responses decreased from 7 to 6.
- Overall average increased from 3.8 to 4.0 after
  excluding the outdated evaluation.

### Outcome
Edited responses require fresh evaluation, preventing
outdated ratings from distorting performance metrics.

## Activity 4 — Dashboard Navigation and Usability

### Objective
Improve dashboard navigation, accessibility and filter
management while preserving the existing application design.

### Problem Identified
The dashboard displayed test case and pending review
counts, but users had to navigate manually to the test
cases page and apply filters.

### How I used Code0
Used Code0 to investigate the existing React component
structure, hash-based navigation and filtering logic.

Reviewed and approved an implementation using URL-based
filter state without introducing additional dependencies.

### Implementation
- Added interactive Test cases and Pending reviews cards.
- Implemented URL-based filters using URLSearchParams.
- Added keyboard navigation and visible focus styling.
- Added a Clear filters action for active filters.
- Improved dashboard descriptions and responsive layouts.
- Corrected Pending filtering for cases without responses.

### Independent Verification
Reviewed the proposed filtering behaviour and identified
an edge case involving test cases with zero responses.

Requested a correction and additional regression coverage.

Independently verified:
- Dashboard navigation and automatic filtering.
- Filter persistence after refreshing.
- Browser Back and Forward navigation.
- Combined model and response filters.
- Keyboard navigation using Tab and Enter.
- Responsive layouts using Chrome DevTools.

### Results
- 13 automated tests passed.
- Zero failed or skipped tests.
- Production build completed successfully.
- All five manual navigation checks passed.
- Dashboard and test case layouts verified at 400 x 608.

### Outcome
Users can navigate directly from dashboard metrics to
relevant test cases while retaining predictable filter
behaviour across navigation and page refreshes.

## Activity 5 — Pre-Merge Code Review and Edge Case Resolution

### Objective
Review the dashboard navigation feature branch before
merging it into main, focusing on correctness,
maintainability, accessibility and regression risks.

### How I used Code0
Requested a read-only review of the changes between
main and feature/dashboard-navigation.

Code0 inspected the implementation, reviewed test coverage
and classified findings according to severity.

### Findings
Two minor issues were identified:

1. Test cases without responses displayed Pending despite
   having no responses available for evaluation.
2. Invalid model filters remained in the URL even when
   the interface displayed All models.

### Independent Verification
I reproduced both issues in the browser before approving
the proposed corrections.

I created a test case without model responses and tested
invalid URL parameters alongside valid filter combinations.

### Implementation
- Introduced a distinct No responses status.
- Centralised case status calculation.
- Added URL filter validation and cleanup.
- Preserved valid filters during URL normalisation.
- Added three targeted regression tests.

### Verification Results
- 16 automated tests passed.
- Zero failures and zero skipped tests.
- MongoDB integration test passed.
- Production build completed successfully.
- Empty-case status verified across both relevant views.
- All four manual URL validation scenarios passed.

### Outcome
Resolved both minor review findings while preserving the
existing architecture, scoring logic and API behaviour.
The feature branch is ready for final merge review.