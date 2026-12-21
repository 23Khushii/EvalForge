import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import app from '../src/app.js'
import { weightedScore, cleanCase, cleanUpdate, presentCase } from '../src/domain/evaluation.js'
import { writeCsv, readCsv } from '../src/domain/csv.js'
import { matches, average, caseStatus } from '../../client/src/lib/metrics.js'
import { validCaseParams } from '../../client/src/lib/filters.js'

const scores = { correctness: 5, relevance: 4, completeness: 3 }
const data = {
  question: 'Why?',
  expected: 'Because',
  answers: [
    { model: 'A', response: 'Text', scores },
    { model: 'B', response: 'Other' },
  ],
}

test('editing a reviewed response resets only that review and updates metrics', () => {
  const old = cleanCase({ ...data, answers: [
    {
  model: 'Orion',
  response: '250 minutes.',
  scores: { correctness: 1, relevance: 4, completeness: 2 },
  notes: 'Wrong',
  failure: 'Incorrect',
},
    { model: 'B', response: '150 minutes.', scores },
  ] })
  const [a, b] = old.answers
  const corrected = { ...a, response: '150 minutes.' }
  const next = cleanUpdate(old, { ...old, answers: [b, corrected] })
  assert.deepEqual(next.answers, [b, { ...corrected, scores: null, notes: '', failure: '' }])
  const shown = presentCase(next)
  assert.equal(average(shown.answers), '4.3')
  const filters = { search: '', model: '', status: '', score: '' }

  assert.equal(matches(shown, { ...filters, model: 'Orion', status: 'pending' }), true)
  assert.equal(matches(shown, { ...filters, status: 'flagged' }), false)

  assert.throws(() => cleanUpdate(old, { ...old, answers: [{ ...corrected, notes: 'New' }] }), /Save/)
  assert.throws(() => cleanUpdate(old, { ...old, answers: [{ ...corrected, scores: {} }] }), /Rate/)
  assert.deepEqual(cleanUpdate(next, { ...next, answers: [corrected] }).answers, [corrected])
})

test('review identity ignores outer whitespace and model casing, and respects case context', () => {
  const old = cleanCase(data)
  const [a] = old.answers
  const edit = (fields) => cleanUpdate(old, { ...old, ...fields }).answers[0]
  assert.deepEqual(edit({ question: ' ' + old.question, expected: old.expected + ' ',
    answers: [{ ...a, response: ' ' + a.response, model: ' a ' }] }).scores, scores)
  assert.equal(edit({ question: 'Different question' }).scores, null)
  assert.equal(edit({ expected: 'Different reference' }).scores, null)
  assert.equal(edit({ answers: [{ ...a, model: 'Renamed' }] }).scores, null)
  assert.throws(() => edit({ answers: [...old.answers, { ...a, model: 'New', notes: 'Fresh' }] }), /Save/)
})

test('case status distinguishes empty cases from all three review states', () => {
  const pending = { score: null }
  const reviewed = { score: 4 }
  assert.equal(caseStatus([]), 'No responses')
  assert.equal(caseStatus([pending]), 'Pending')
  assert.equal(caseStatus([pending, reviewed]), 'In review')
  assert.equal(caseStatus([reviewed]), 'Reviewed')
})

test('invalid filters are removed without losing valid filters or encoded text', () => {
  const params = new URLSearchParams('model=UnknownModel&status=pending&score=bad&search=C%2B%2B+%26+%23')
  const valid = validCaseParams(params, ['A'])
  assert.equal(valid.toString(), 'status=pending&search=C%2B%2B+%26+%23')
  assert.equal(params.get('model'), 'UnknownModel')
  assert.equal(validCaseParams(new URLSearchParams('model=UnknownModel'), []).toString(), '')
})

test('valid model and score survive cleanup, including a repeated model parameter', () => {
  const params = new URLSearchParams('model=bad&model=A%2BB&status=bad&score=high')
  const valid = validCaseParams(params, ['A+B'])
  assert.equal(valid.toString(), 'model=A%2BB&score=high')
  assert.equal(validCaseParams(valid, ['A+B']).toString(), valid.toString())
})

test('cases without responses appear unfiltered but never match Pending', () => {
  const item = { ...data, answers: [] }
  assert.equal(matches(item, { search: '' }), true)
  assert.equal(matches(item, { search: '', status: 'pending' }), false)
})

test('Pending matches individual unscored answers and returns each case once', () => {
  const mixed = presentCase(cleanCase(data))
  const multiple = presentCase(cleanCase({
    ...data,
    answers: data.answers.map(({ model, response }) => ({ model, response })),
  }))
  const pending = { search: '', status: 'pending' }
  assert.equal(matches(mixed, { ...pending, model: 'A' }), false)
  assert.equal(matches(mixed, { ...pending, model: 'B' }), true)
  assert.equal(matches(mixed, { ...pending, score: 'high' }), false)
  assert.deepEqual([mixed, multiple].filter((item) => matches(item, pending)), [mixed, multiple])
})

test('weighted scores and pending reviews', () => {
  assert.equal(weightedScore(scores), 4.3)
  assert.equal(weightedScore(null), null)
  assert.equal(average([{ score: 4.3 }, { score: null }]), '4.3')
  assert.equal(average([]), null)
})
test('case validation trims text and rejects invalid input', () => {
  assert.equal(cleanCase({ ...data, question: ' Why? ' }).question, 'Why?')
  for (const question of ['', 7, ' ', 'x'.repeat(1001)])
    assert.throws(() => cleanCase({ ...data, question }))
  assert.throws(() => cleanCase({ ...data, answers: {} }))
  assert.throws(
    () => cleanCase({ ...data, answers: [...data.answers, { model: ' a ', response: 'test' }] }),
    /unique/,
  )
})
test('review requires all integer ratings or none', () => {
  for (const n of [-1, 0, 6, 1.5, '3', null, undefined]) {
    assert.throws(() =>
      cleanCase({
        ...data,
        answers: [{ ...data.answers[0], scores: { ...scores, relevance: n } }],
      }),
    )
  }
  assert.throws(() =>
    cleanCase({ ...data, answers: [{ ...data.answers[1], failure: 'Incomplete' }] }),
  )
  assert.throws(() => cleanCase({ ...data, answers: [{ ...data.answers[0], failure: 'unknown' }] }))
})
test('CSV handles quoted commas, multiline responses, empty cases and rescoring', () => {
  const items = [
    cleanCase({ ...data, question: 'What, "exactly"?', expected: 'first\nsecond' }),
    cleanCase({ question: 'TBD', expected: 'Yes' }),
  ]
  const csv = writeCsv(items).replace('"4.3"', '"0"')
  assert.deepEqual(readCsv(csv), items)
  assert.match(writeCsv([{ question: '=1+2', expected: 'Yes', answers: [] }]), /'=1\+2/)
})
test('CSV rejects duplicate headers, invalid rows and conflicting references', () => {
  for (const input of [
    'question,question\nfoo,foo',
    'question,expected\nq,a\nq,b',
    'question,expected\nq',
    'question,expected\nq,',
    'wrong\nheader',
    'question,expected\n' + 'a,b\n'.repeat(201),
  ])
    assert.throws(() => readCsv(input))
})
test('demo includes six cases and eighteen responses', () => {
  const items = readCsv(
    readFileSync(new URL('../../client/public/sample.csv', import.meta.url), 'utf8'),
  )
  assert.equal(items.length, 6)
  assert.equal(items.flatMap((c) => c.answers).length, 18)
})
test('filters must match the same response', () => {
  const item = cleanCase(data)
  item.answers[0].score = 4.3
  assert.equal(matches(item, { search: '', model: 'B', score: 'high' }), false)
  assert.equal(matches(item, { search: 'why', model: 'B', status: 'pending' }), true)
  assert.equal(matches(item, { search: 'Other', model: 'A' }), false)
})
test('health, unknown routes and malformed requests', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  assert.equal((await fetch(base + '/api/health')).status, 200)
  assert.equal((await fetch(base + '/missing')).status, 404)
  for (const body of ['{', '{}', JSON.stringify({ ...data, answers: [{}] })]) {
    const res = await fetch(base + '/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    assert.equal(res.status, 400)
  }
})
