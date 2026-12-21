# EvalForge

EvalForge is a MERN app for manually comparing AI responses against a reference answer. Reviewers can enter responses or import a CSV, rate each answer, and compare model scores and failure patterns. The app works locally without model API keys.

![EvalForge overview with fictional data](docs/overview.png)

## Run locally

Use Node.js 22.12+ or 24 with npm. To get the source with Git, run

```sh
git clone https://github.com/23Khushii/EvalForge.git
cd EvalForge
```

Start MongoDB using **one** of the following options.

- With Docker Desktop running, open a terminal in the folder containing this README and run `docker compose up -d`. This starts MongoDB 7 with a persistent volume and maps host port `127.0.0.1:27018` to container port `27017`. The server defaults to `mongodb://127.0.0.1:27018/evalforge`. Use `docker compose down` to stop it.
- To use a standalone MongoDB instance on port 27017, set `MONGODB_URI=mongodb://127.0.0.1:27017/evalforge` in your environment or in `server/.env`. For another instance, use its connection URI. If you need to create `server/.env`, copy `server/.env.example` first. Keep credentials out of Git.

From the same project folder, run

```sh
npm run setup
npm start
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000). Setup installs both packages from lockfiles and builds the React UI. After setup, use `npm start` to serve the UI and API together. If you change frontend code, use `npm run build` and refresh, or use development mode.

For live editing, stop the normal start command, run `npm run dev:server` and `npm run dev:client` in separate terminals and open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite forwards API requests to port 5000.

## Try it

Click **Load sample cases** in an empty workspace. Six synthetic questions and 18 fictional model responses will be saved to the configured database. You can also start with **New test case**.

1. Create a test case with a question and expected answer. Add up to six named model responses. A question can also be saved without any responses.
2. In **Test cases**, search the text or filter individual responses by model, review status and score. Open the question to compare the responses side by side. A mixed case can match both pending and reviewed searches.
3. Select **Edit & rate** to score responses, add notes or mark a failure. Use **Clear ratings** to reopen a review. Save the changes to refresh the averages.
4. Use **Overview** for counts, average model scores, flagged response categories and recent cases. Export the full workspace as CSV.

### Dashboard shortcuts and filters

**Test cases** opens the full list. **Pending reviews** opens `#cases?status=pending`. The card counts individual unrated responses. The list shows each matching case once, so two pending responses in one case contribute two to the card and one row to the list. Cases with **No responses** appear in the full list and have nothing to review.

Filters are stored in the URL. Refresh keeps the current selection, and Back and Forward restore earlier selections. Typing in search updates the current history entry. **Clear filters** returns to `#cases`.
![Test cases filtered by pending reviews](docs/response_pending.png)

### What happens when an answer changes?

If you correct a reviewed response, the editor warns you before clearing its ratings, notes and failure label. Save the correction, then reopen the case to review the new answer. Other unchanged responses keep their reviews. Changing the question or reference answer resets reviews across the case because the criteria for judging every response may have changed.

![Sample responses and their review criteria](docs/compare.png)

See the [walkthrough](docs/walkthrough.md) for a hands-on example and the request flow.

## Scoring

Each criterion takes an integer from 1 to 5. Correctness measures factual accuracy, relevance measures how directly the response answers the question, and completeness measures coverage of the requested information. A score of 1 is poor, 3 is partial and 5 is excellent.

```text
overall = 0.50 * correctness + 0.30 * relevance + 0.20 * completeness
```

The server rounds to one decimal place. A 5, 4, 3 review scores 4.3. All three ratings must be supplied together. Unrated responses stay pending and are excluded from averages. Each rated response has equal weight in the overall average. One optional failure label can be assigned per rated response. A model's average only covers its reviewed questions, which can differ from other models' samples.

## CSV format

Use the [sample file](client/public/sample.csv) as a template. The first row contains lowercase field names.

```csv
question,expected,model,response,correctness,relevance,completeness,failure,notes
What is 2 + 2?,4,Model A,4,5,5,5,,
What is 2 + 2?,4,Model B,5,1,4,2,Incorrect,Arithmetic error
```

- Only `question` and `expected` are required for an empty case. Use one row per response with both `model` and `response`. A repeated question in the file must have the same expected answer and distinct model names.
- Use blank ratings for pending responses. Allowed failure labels are Incorrect, Incomplete, Hallucination and Off-topic. The exported `score` column is calculated and ignored during import.
- Import accepts up to 200 data rows and 1 MB of UTF-8 CSV per upload. It checks the full file before writing, rejects questions already in the database and never intentionally overwrites existing cases. Separate simultaneous imports are not transactional.
- Export includes all cases, independent of active filters. Spreadsheet formula prefixes are escaped with an apostrophe, which is retained if reimported.

## Architecture

React with Vite → Express on Node.js → Mongoose → MongoDB

Each test case is a MongoDB document with embedded responses. Saving a case replaces its question, reference and complete response list in one document update. Updates and deletes check the version read by the client. A stale version returns HTTP 409. Refresh and review the saved data before trying again.

| Method | Path | Operation |
| --- | --- | --- |
| GET | /api/health | Check the API process |
| GET | /api/cases | Get cases, rubric weights and failure labels |
| POST | /api/cases | Create a case |
| PUT | /api/cases/:id | Replace a case with its current version in the body |
| DELETE | /api/cases/:id | Delete a case with its current version in the body |
| POST | /api/cases/import | Send raw text/csv |
| GET | /api/cases/export | Download results |

React components live in `client/src/components`. The server separates HTTP routes, controllers, domain rules, data models and error handling in `server/src`.

## Tests

`npm test` runs the Node test suite. It covers scoring, validation, CSV parsing and escaping, filtering, HTTP errors and the sample dataset. The database integration test is skipped unless you set `TEST_MONGODB_URI`.

For the MongoDB integration test, use a local development instance with permission to create and drop a temporary database. Set `TEST_MONGODB_URI` independently of `MONGODB_URI`. For the running Docker Compose instance, run these commands in PowerShell.

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27018/evalforge_test"
npm.cmd test
npm.cmd run build
Remove-Item Env:TEST_MONGODB_URI
```

The test creates a randomly named database and removes it after testing. It covers record creation, persisted ratings, malformed IDs, stale edits, duplicate handling, CSV import/export and deletion.

## AI-assisted development and verification

I used ChatGPT for the initial scaffold and Code0 with Codex in VS Code for the five activities below. I checked the results locally using PowerShell, MongoDB and the browser. The [Code0 activity log](docs/code0-log.md) records the work in detail.

| Activity | Change or finding | How I checked it |
| --- | --- | --- |
| Architecture analysis | Traced the path from the React editor to MongoDB and back. | Compared the analysis with the source files and checked the running application. |
| Database configuration | Aligned the MongoDB host port with Docker Compose and replaced a deprecated Mongoose update option. | Checked the port mapping and ran all 9 tests, including stale updates and deletes. |
| Stale evaluations | Cleared obsolete review data when a response changes. | Corrected Orion's answer from 250 to 150 minutes. Orion returned to Pending while the other two scores stayed at 5.0. All 11 tests passed. |
| Dashboard navigation | Linked two cards to the case list and made filters URL-driven. | Checked keyboard navigation, history, refresh and mobile layout. All 13 tests passed. |
| Pre-merge review | Distinguished empty cases from pending reviews and removed invalid filter values after data loaded. | Verified the empty case in both views and checked invalid URLs in the browser. All 16 tests passed, including MongoDB, and the production build succeeded. |

## Limitations

- EvalForge is a local, single-user tool without authentication or access controls. Keep the server private and use synthetic data.
- Reviewers supply the responses and ratings. Model comparisons depend on the questions reviewed for each model.
- The app loads all cases into memory and is intended for small datasets. Concurrent CSV imports are not transactional.
- The app does not keep a history of discarded reviews or migrate older single-response collections.
