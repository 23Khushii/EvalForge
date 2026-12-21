import React from 'react'
import { Files, MessagesSquare, Clock3, Star } from 'lucide-react'
import CaseList, { Empty } from './CaseList'
import { average } from '../lib/metrics'

const colors = ['#6954dc', '#f3a64b', '#e86a83', '#27b69c']
function FailureChart({ answers, failures }) {
  const counts = failures.map((f) => answers.filter((a) => a.failure === f).length)
  const total = counts.reduce((a, b) => a + b, 0)
  let position = 0
  const stops = counts.map((count, i) => {
    const start = position
    position += (100 * count) / (total || 1)
    return colors[i] + ' ' + start + '% ' + position + '%'
  })
  return (
    <section className="panel chart">
      <h2>Failure breakdown</h2>
      <div className="breakdown">
        <div
          className="donut"
          style={{ background: total ? 'conic-gradient(' + stops.join(',') + ')' : '#eff0f5' }}
        >
          <div>
            <strong>{total}</strong>Flagged
          </div>
        </div>
        <div className="legend">
          {failures.map((f, i) => (
            <div key={f}>
              <i style={{ background: colors[i] }} />
              {f}
              <b>{counts[i]}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
function Performance({ answers }) {
  const grouped = new Map()
  for (const a of answers) {
    if (!grouped.has(a.model)) grouped.set(a.model, [])
    grouped.get(a.model).push(a)
  }
  const scores = [...grouped]
    .map(([model, list]) => ({ model, value: average(list), n: list.length }))
    .sort((a, b) => b.value - a.value)
  return (
    <section className="panel chart">
      <div className="row">
        <h2>Model performance</h2>
        <span className="muted small">Avg. score / 5</span>
      </div>
      {scores.length === 0 ? (
        <p className="muted">Rate a response to see its model average.</p>
      ) : (
        <div className="ranking">
          {scores.map(({ model, value, n }) => (
            <div className="barrow" key={model}>
              <div className="barlabel" title={model}>
                {model}
              </div>
              <div className="track">
                <div style={{ width: value * 20 + '%' }} />
              </div>
              <b>{value}</b>
              <span>{n} rated</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
export default function Overview({ items, failures, ...actions }) {
  const all = items.flatMap((c) => c.answers)
  const rated = all.filter((a) => a.score != null)
  const stats = [
    ['Test cases', items.length, Files, 'purple', '#cases'],
    ['Responses', all.length, MessagesSquare, 'blue'],
    ['Pending reviews', all.length - rated.length, Clock3, 'orange', '#cases?status=pending'],
    ['Average score', average(rated) ?? '—', Star, 'green'],
  ]
  return (
    <>
      <section className="stats">
        {stats.map(([label, value, Icon, color, href]) => {
          const Card = href ? 'a' : 'div'
          return (
          <Card className="panel stat" key={label} href={href}>
            <span className={'tile ' + color}>
              <Icon />
            </span>
            <div>
              <div>{label}</div>
              <strong>
                {value}
                {label === 'Average score' && <small> / 5</small>}
              </strong>
            </div>
          </Card>
          )
        })}
      </section>
      {!items.length ? (
        <Empty {...actions} />
      ) : (
        <>
          <div className="charts">
            <Performance answers={rated} />
            <FailureChart answers={rated} failures={failures} />
          </div>
          <CaseList items={items} recent compare={actions.compare} edit={actions.edit} />
        </>
      )}
    </>
  )
}
