import { parse } from 'csv-parse/sync'
import { badRequest, cleanCase, criteria, weightedScore } from './evaluation.js'

const fields = [
  'question',
  'expected',
  'model',
  'response',
  ...criteria,
  'failure',
  'notes',
  'score',
]
export function readCsv(data) {
  if (typeof data !== 'string') throw badRequest('Choose a CSV file.')
  let rows
  try {
    rows = parse(data, { bom: true, skip_empty_lines: true, trim: true })
  } catch (e) {
    throw badRequest(
      'Invalid CSV near line ' + (e.lines || 1) + '. Check quoting and column counts.',
    )
  }
  const headers = rows.shift() || []
  if (
    new Set(headers).size !== headers.length ||
    headers.some((h) => !fields.includes(h)) ||
    !headers.includes('question') ||
    !headers.includes('expected')
  )
    throw badRequest('Use the supplied CSV headers. Question and expected answer are required.')
  if (!rows.length || rows.length > 200) throw badRequest('Include 1–200 data rows.')
  const groups = new Map()
  for (const [i, values] of rows.entries()) {
    const row = Object.fromEntries(headers.map((h, j) => [h, values[j].trim()]))
    const { question, expected, model, response, failure, notes } = row
    const item = groups.get(question) || { question, expected, answers: [] }
    try {
      if (item.expected !== expected)
        throw badRequest('Expected answers differ for the same question.')
      const scores = criteria.some((key) => row[key])
        ? Object.fromEntries(criteria.map((k) => [k, Number(row[k])]))
        : null
      if (model || response || scores || failure || notes)
        item.answers.push({ model, response, failure, notes, scores })
      groups.set(question, cleanCase(item))
    } catch (error) {
      throw badRequest('Row ' + (i + 2) + ': ' + error.message)
    }
  }
  return [...groups.values()]
}

// Quote fields and neutralize formulas before a spreadsheet opens user-supplied text.
function cell(value) {
  let s = String(value ?? '')
  if (/^\s*[=+@-]/.test(s)) s = "'" + s
  return '"' + s.replaceAll('"', '""') + '"'
}
export function writeCsv(items) {
  const rows = [fields.join(',')]
  for (const item of items) {
    for (const a of item.answers.length ? item.answers : [{}]) {
      const values = [
        item.question,
        item.expected,
        a.model,
        a.response,
        ...criteria.map((k) => a.scores?.[k]),
        a.failure,
        a.notes,
        weightedScore(a.scores),
      ]
      rows.push(values.map(cell).join(','))
    }
  }
  return rows.join('\r\n') + '\r\n'
}
