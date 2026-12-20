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