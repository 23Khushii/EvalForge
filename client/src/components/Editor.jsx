import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Dialog } from './Dialogs'
import { modelKey, needsReview } from '../../../server/src/domain/evaluation.js'

const blank = () => ({ model: '', response: '', scores: null, failure: '', notes: '' })
function AnswerFields({ answer, index, set, remove, weights, failures, pending }) {
  return (
    <section className="answer-form">
      <div className="row">
        <h3>Response {index + 1}</h3>
        <button
          className="icon"
          type="button"
          aria-label={'Remove response ' + (index + 1)}
          onClick={remove}
        >
          <Trash2 />
        </button>
      </div>
      <label>
        Model name
        <input
          required
          maxLength={80}
          value={answer.model}
          onChange={(e) => set({ model: e.target.value })}
        />
      </label>
      <label>
        Model response
        <textarea
          required
          rows={3}
          maxLength={10000}
          value={answer.response}
          onChange={(e) => set({ response: e.target.value })}
        />
      </label>
      {pending ? (
        <p className="hint">
          Pending — save this new or changed response, then reopen the case to review it.
        </p>
      ) : (
        <ReviewFields answer={answer} set={set} weights={weights} failures={failures} />
      )}
    </section>
  )
}

function ReviewFields({ answer, set, weights, failures }) {
  const keys = Object.keys(weights)
  const complete = keys.every((key) => answer.scores?.[key])
  return (
    <>
      <div className="row">
        <strong>Review</strong>
        {answer.scores && (
          <button
            type="button"
            className="plain"
            onClick={() => set({ scores: null, failure: '' })}
          >
            Clear ratings
          </button>
        )}
      </div>
      <div className="rubric">
        {keys.map((key) => (
          <label key={key}>
            <span>
              {key} · {Math.round(weights[key] * 100)}%
            </span>
            <select
              value={answer.scores?.[key] || ''}
              required={!!answer.scores}
              onChange={(e) => {
                const next = { ...answer.scores, [key]: Number(e.target.value) }
                set({
                  scores: Object.values(next).some(Boolean) ? next : null,
                  failure: e.target.value ? answer.failure : '',
                })
              }}
            >
              <option value="">Unrated</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="hint">
        Rate all three from 1 (poor) to 5 (excellent), or leave all blank for a pending review.
      </p>
      <label>
        Failure type
        <select
          disabled={!complete}
          value={answer.failure}
          onChange={(e) => set({ failure: e.target.value })}
        >
          <option value="">None</option>
          {failures.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <label>
        Notes (optional)
        <textarea
          rows={2}
          maxLength={1000}
          value={answer.notes}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </label>
    </>
  )
}
export default function Editor({ item, save, weights, failures, ...props }) {
  const [draft, setDraft] = useState(item || { question: '', expected: '', answers: [] })
  const { answers } = draft
  // Keep reviews by model while text changes, even through a rename or revert.
  const [reviews, setReviews] = useState(() => new Map(
    item?.answers.map(({ model, scores, notes, failure }) => [
      modelKey({ model }), { scores, notes, failure },
    ]),
  ))
  const pending = answers.map((answer) => needsReview(item, draft, answer))
  const retained = new Set(answers.filter((_, i) => !pending[i]).map(modelKey))
  const lost = item?.answers.filter((original) => {
    const key = modelKey(original)
    const review = reviews.get(key)
    return !retained.has(key) && (original.scores || original.notes || review.scores || review.notes)
  }).length
  const warning = lost
    ? `Saving will discard ratings, failure types and notes for ${lost} ${lost === 1 ? 'response' : 'responses'}, including unsaved reviews. Revert the edits to keep them.`
    : ''

  function submit() {
    if (!item) return save(draft)
    if (warning && !window.confirm(warning + ' Save changes?')) return
    save({ ...draft, answers: answers.map(({ model, response }, i) => ({
      model, response, ...(pending[i] ? {} : reviews.get(modelKey({ model }))),
    })) })
  }
  function change(fields) {
    setDraft((prev) => ({ ...prev, ...fields }))
  }
  return (
    <Dialog
      {...props}
      title={item ? 'Edit test case' : 'New test case'}
      submitLabel={item ? 'Save changes' : 'Create test case'}
      onSubmit={submit}
      wide
    >
      <label>
        Question
        <textarea
          aria-label="Question"
          required
          maxLength={1000}
          rows={2}
          placeholder="What should the model answer?"
          value={draft.question}
          onChange={(e) => change({ question: e.target.value })}
        />
      </label>
      <label>
        Expected answer
        <textarea
          aria-label="Expected answer"
          required
          maxLength={5000}
          rows={3}
          placeholder="Enter the reference answer"
          value={draft.expected}
          onChange={(e) => change({ expected: e.target.value })}
        />
      </label>
      {warning && <p className="alert" role="alert">{warning}</p>}
      {answers.map((answer, i) => (
        <AnswerFields
          key={i}
          index={i}
          pending={pending[i]}
          answer={item ? { ...answer, ...reviews.get(modelKey(answer)) } : answer}
          weights={weights}
          failures={failures}
          set={(fields) => {
            if (item && !('model' in fields || 'response' in fields)) {
              const key = modelKey(answer)
              setReviews(new Map(reviews).set(key, { ...reviews.get(key), ...fields }))
              return
            }
            change({ answers: answers.map((a, j) => (i === j ? { ...a, ...fields } : a)) })
          }}
          remove={() => change({ answers: answers.filter((a, j) => j !== i) })}
        />
      ))}
      {answers.length < 6 && (
        <button
          type="button"
          className="add"
          onClick={(e) => {
            change({ answers: [...answers, blank()] })
            const form = e.currentTarget.form
            requestAnimationFrame(() =>
              form.querySelector('.answer-form:last-of-type input')?.focus(),
            )
          }}
        >
          <Plus />
          Add response
        </button>
      )}
    </Dialog>
  )
}
