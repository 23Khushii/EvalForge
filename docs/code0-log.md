# Code0 development log

The entries below are prompts for planned activities. Record what actually happened in VS Code. Replace this planning page with 3–5 completed entries before submitting, and summarize them in the README.

## Questions to investigate
1. Trace a save from the editor to MongoDB. Which file decides whether the UI displays a pending review? Does the server trust a score supplied by the client?
2. Review the CSV parser and the provided tests. Propose one additional invalid input case. Write and run a test for that input, then check the resulting error in the browser.
3. Trace how a stale version is handled. Open a test case in two tabs, save a change in the first and try to save the original in the second. Check the HTTP response in DevTools and confirm the first edit survived.
4. Examine response filtering. What would happen if one model is rated 5 and a second model is pending? Use a fixture to verify that filtering for the second model and a high score yields no match.
5. Find one issue in the editor or comparison screen and suggest a minimal fix. Verify it using a failing example before changing the code, then repeat the same steps.

## Entry template

- Date and task
- Prompt or question
- Code0 suggestion and affected files
- Independent check, including expected and actual result
- Decision, final outcome and commit if applicable

Do not include access tokens, database credentials or proprietary data.
