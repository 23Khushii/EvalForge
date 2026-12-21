# Getting familiar with EvalForge

## Review a sample answer

1. On a fresh local database, click **Load sample cases**. This imports fictional data through the same endpoint as a CSV upload. The sample has six questions, eighteen responses and two pending reviews.
2. On **Overview**, select **Pending reviews**. Check that the Test cases page opens with **Pending** selected. A case labelled *In review* has both rated and pending responses. The filter always returns the entire case to preserve context.
3. Open the question about Git branches. Compare the reference answer with Nova Mini's response. Choose **Edit & rate**, scroll to Nova Mini and assign 5 for correctness, 5 for relevance and 4 for completeness.
4. The weighted score should be 4.8. Save and refresh the browser. Check the value again, then check that the overview now shows one pending response.
5. Export the CSV and find the same row. The score is calculated by the backend. A supplied score column in imported data is ignored.
6. To check duplicate handling, try importing the sample again. An error should appear, and the number of cases should remain six.

## Check that an edited response loses its old review

1. Clear the filters and open **Convert 2.5 hours into minutes.** In the original sample, Orion answers 250 minutes and has an Incorrect flag.
2. Choose **Edit & rate** and change only Orion's answer to 150 minutes. Save and confirm the warning about discarding one review.
3. Verify that Orion is **Pending**. Atlas Pro and Ember should each retain a score of 5.0. Refresh and check that the result persists.
4. Return to **Overview** and open **Pending reviews**. The case appears once, with the other responses available for comparison.

## Check empty cases and filter links

1. Create a new question with an expected answer and no responses. Check that **No responses** appears in Overview and Test cases. The pending review count should stay the same.
2. Open [a link with an unknown model](http://127.0.0.1:5000/#cases?model=UnknownModel&status=pending) using the local sample data. After loading, the URL should end in `#cases?status=pending`. The empty case should be absent.
3. Choose **Clear filters**. All cases should return. Use Back to restore Pending and Forward to restore the full list.

## Trace one request

Open these files in order while the browser's Network panel is open.

1. `client/src/components/Editor.jsx` holds a draft in React state. Cancel discards it.
2. `client/src/main.jsx` chooses POST for a new case or PUT for a change and calls `client/src/lib/api.js`.
3. `server/src/routes/cases.js` maps the request to a controller. The controller validates the payload with `domain/evaluation.js`, then uses Mongoose to write a document.
4. When updating, MongoDB must match the ID and the version of the case the reviewer opened. If another tab saved first, the API responds with 409 and keeps the newer data intact.
5. The server calculates response scores before sending JSON. React replaces that case in state and updates the dashboard. A reload fetches the data from MongoDB.

## Decisions worth explaining

- One question can have zero to six responses. Each response belongs to exactly one question, so the document stores them together. A single update saves the case and its responses atomically.
- Null means pending. Including such a response as a zero would penalize models that have yet to be reviewed.
- The evaluator chooses one optional failure label. A low rating on its own does not indicate whether an answer was incomplete or factually wrong.
- Model averages reflect the reviewed samples available. Compare the same question to make a fairer judgement when sample sizes or difficulty differ.
