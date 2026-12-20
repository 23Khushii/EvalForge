import React, { useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Search,
  Trash2,
  Pencil,
  Layers,
  FileQuestion,
} from 'lucide-react'
import { average, matches } from '../lib/metrics'
export function Empty({ sample, busy }) {
  return (
    <section className="panel empty">
      <div className="tile purple">
        <Layers />
      </div>
      <h2>Start your first evaluation</h2>
      <p>
        Create a question and add responses, or explore six sample cases with fictional models and
        ratings.
      </p>
      <button onClick={sample} disabled={busy}>
        {busy ? 'Loading…' : 'Load sample cases'}
      </button>
    </section>
  )
}
export function Score({ value }) {
  return value == null ? (
    <span className="muted">—</span>
  ) : (
    <span className={'score ' + (value >= 4 ? 'green' : value >= 3 ? 'orange' : 'red')}>
      {Number(value).toFixed(1)}
    </span>
  )
}
function CaseRow({ item, compare, edit, remove }) {
  const { answers } = item
  const count = answers.filter((a) => a.score != null).length
  const complete = answers.length > 0 && count === answers.length
  const status = complete ? 'Reviewed' : count ? 'In review' : 'Pending'
  return (
    <tr>
      <td>
        <button className="question" title={item.question} onClick={() => compare(item)}>
          {item.question}
        </button>
      </td>
      <td className="models">
        {answers.length ? (
          <div>
            {answers.slice(0, 2).map((a) => (
              <span key={a.model} title={a.model}>
                {a.model}
              </span>
            ))}
            {answers.length > 2 && <span>+{answers.length - 2}</span>}
          </div>
        ) : (
          '—'
        )}
      </td>
      <td>
        <span className={'pill ' + (complete ? 'green' : count ? 'purple' : 'orange')}>
          {status}
        </span>
      </td>
      <td>
        <Score value={average(answers)} />
      </td>
      <td>
        <div className="controls">
          <button
            className="icon"
            title="Edit test case"
            aria-label={'Edit ' + item.question}
            onClick={() => edit(item)}
          >
            <Pencil />
          </button>
          {remove && (
            <button
              className="icon"
              title="Delete test case"
              aria-label={'Delete ' + item.question}
              onClick={() => remove(item)}
            >
              <Trash2 />
            </button>
          )}
          <button
            className="icon"
            title="View responses"
            aria-label={'View ' + item.question}
            onClick={() => compare(item)}
          >
            <ChevronRight />
          </button>
        </div>
      </td>
    </tr>
  )
}
const initial = { search: '', model: '', status: '', score: '' }
export default function CaseList({ items, recent = false, ...actions }) {
  const [filters, setFilters] = useState(initial)
  const options = (key) => ({
    value: filters[key],
    onChange: (e) => setFilters({ ...filters, [key]: e.target.value }),
  })
  const models = [...new Set(items.flatMap((item) => item.answers.map((a) => a.model)))].sort()
  const visible = recent ? items.slice(0, 5) : items.filter((item) => matches(item, filters))
  if (!items.length) return <Empty {...actions} />
  return (
    <section className="panel list">
      {recent ? (
        <div className="row list-head">
          <h2>Recent test cases</h2>
          <a className="inline" href="#cases">
            View all <ArrowRight />
          </a>
        </div>
      ) : (
        <div className="filters">
          <div className="search">
            <Search />
            <input
              type="search"
              aria-label="Search cases"
              placeholder="Search test cases…"
              {...options('search')}
            />
          </div>
          <select aria-label="Filter model" {...options('model')}>
            <option value="">All models</option>
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select aria-label="Filter status" {...options('status')}>
            <option value="">All responses</option>
            <option value="pending">Pending</option>
            <option value="reviewed">Reviewed</option>
            <option value="flagged">Flagged</option>
          </select>
          <select aria-label="Filter score" {...options('score')}>
            <option value="">All scores</option>
            <option value="high">4 to 5</option>
            <option value="mid">3 to below 4</option>
            <option value="low">Below 3</option>
          </select>
        </div>
      )}
      {!visible.length ? (
        <div className="empty">
          <FileQuestion />
          <h3>No matching test cases</h3>
          <button onClick={() => setFilters(initial)}>Clear filters</button>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Question</th>
              <th className="models">Models</th>
              <th>Status</th>
              <th>Avg. score</th>
              <th aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <CaseRow key={item.id} item={item} {...actions} />
            ))}
          </tbody>
        </table>
      )}
      {!recent && (
        <div className="count">
          {visible.length} of {items.length} cases · Filters match individual responses. Averages
          include all reviewed responses in the case.
        </div>
      )}
    </section>
  )
}
