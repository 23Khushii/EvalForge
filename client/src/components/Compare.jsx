import React from 'react'
import { Pencil, Flag } from 'lucide-react'
import { Score, Empty } from './CaseList'
function Answer({ a, weights }) {
  return (
    <article className="panel review">
      <div className="row">
        <h2>{a.model}</h2>
        {a.scores ? <Score value={a.score} /> : <span className="pill orange">Pending</span>}
      </div>
      <p>{a.response}</p>
      <div className="criteria">
        {Object.entries(weights).map(([key, weight]) => (
          <div className="row" key={key}>
            <span>
              {key} <small>{Math.round(weight * 100)}%</small>
            </span>
            <div className="ticks">
              {[1, 2, 3, 4, 5].map((n) => (
                <i key={n} className={n <= a.scores?.[key] ? 'on' : ''} />
              ))}
            </div>
            <b>{a.scores?.[key] ?? '—'}/5</b>
          </div>
        ))}
      </div>
      {a.failure && (
        <span className="flag">
          <Flag />
          {a.failure}
        </span>
      )}
      {a.notes && <p className="notes">{a.notes}</p>}
    </article>
  )
}
export default function Compare({ items, selected, select, weights, edit, ...actions }) {
  if (!items.length) return <Empty {...actions} />
  const current =
    items.find((c) => c.id === selected) || items.find((c) => c.answers.length > 1) || items[0]
  return (
    <>
      <div className="panel prompt">
        <div className="row">
          <label htmlFor="caseSelect">Test case</label>
          <button className="plain" onClick={() => edit(current)}>
            <Pencil />
            Edit & rate
          </button>
        </div>
        <select id="caseSelect" value={current.id} onChange={(e) => select(e.target.value)}>
          {items.map((c) => (
            <option value={c.id} key={c.id}>
              {c.question}
            </option>
          ))}
        </select>
        <h2 className={current.question.length > 45 ? 'long-text' : 'short-text'}>
          {current.question}
        </h2>
        <h3>Expected answer</h3>
        <p>{current.expected}</p>
      </div>
      <div
        className={
          current.answers.length % 3 === 0 && current.answers.length ? 'pair triple' : 'pair'
        }
      >
        {current.answers.map((a) => (
          <Answer key={a.model} a={a} weights={weights} />
        ))}
        {current.answers.length < 2 && (
          <button className="add panel" onClick={() => edit(current)}>
            Add a response to compare
          </button>
        )}
      </div>
      <p className="explanation">
        Scores use a weighted average of the three ratings, rounded to one decimal. Pending
        responses have no score.
      </p>
    </>
  )
}
