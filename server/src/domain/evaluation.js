export const weights = { correctness: 0.5, relevance: 0.3, completeness: 0.2 }
export const failures = ['Incorrect', 'Incomplete', 'Hallucination', 'Off-topic']
export const criteria = Object.keys(weights)

export function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 })
}
function text(value, label, max, required = true) {
  if (typeof value !== 'string' || (required && !value.trim()) || value.length > max)
    throw badRequest(label + ' must be ' + (required ? '1' : '0') + '–' + max + ' characters.')
  return value.trim()
}

export function weightedScore(scores) {
  if (!scores) return null
  const total = criteria.reduce((sum, key) => sum + scores[key] * weights[key], 0)
  return Math.round(total * 10) / 10
}

function cleanAnswer(answer) {
  const model = text(answer?.model, 'Model name', 80)
  const response = text(answer.response, 'Response', 10000)
  const notes = text(answer.notes ?? '', 'Review notes', 1000, false)
  const failure = answer.failure ?? ''
  if (failure !== '' && !failures.includes(failure))
    throw badRequest('Choose a valid failure type.')
  let scores = null
  if (answer.scores != null) {
    scores = {}
    for (const key of criteria) {
      const number = answer.scores[key]
      if (!Number.isInteger(number) || number < 1 || number > 5)
        throw badRequest('Rate all three criteria from 1 to 5, or leave all three blank.')
      scores[key] = number
    }
  } else if (failure) throw badRequest('Rate this response before assigning a failure.')
  return { model, response, notes, failure, scores }
}

export function cleanCase(input) {
  const question = text(input?.question, 'Question', 1000)
  const expected = text(input.expected, 'Expected answer', 5000)
  const answers = input.answers ?? []
  if (!Array.isArray(answers) || answers.length > 6)
    throw badRequest('A test case can have up to six responses.')
  const clean = answers.map(cleanAnswer)
  const names = clean.map((a) => a.model.toLowerCase())
  if (new Set(names).size !== names.length)
    throw badRequest('Each model must have a unique name within the case.')
  return { question, expected, answers: clean }
}

export const modelKey = (answer) => answer.model.trim().toLowerCase()

export function needsReview(previous, draft, answer) {
  if (!previous) return false
  const original = previous.answers.find((a) => modelKey(a) === modelKey(answer))
  return !original || original.response.trim() !== answer.response.trim() ||
    previous.question.trim() !== draft.question.trim() ||
    previous.expected.trim() !== draft.expected.trim()
}

export function cleanUpdate(previous, input) {
  const next = cleanCase(input)
  for (const answer of next.answers) {
    if (!needsReview(previous, next, answer)) continue
    // A full-case PUT may echo the old review, including after a model rename.
    const original = previous.answers.find((a) => modelKey(a) === modelKey(answer))
    const candidates = original ? [original] : previous.answers.filter(
      (a) => !next.answers.some((b) => modelKey(a) === modelKey(b)),
    )
    const echoed = candidates.some((a) =>
      answer.notes === (a.notes ?? '') && answer.failure === (a.failure ?? '') &&
      criteria.every((key) => answer.scores?.[key] === a.scores?.[key]),
    )
    if ((answer.scores || answer.notes || answer.failure) && !echoed)
      throw badRequest('Save new or edited responses as pending before reviewing them.')
    Object.assign(answer, { scores: null, failure: '', notes: '' })
  }
  return next
}

export function presentCase(doc) {
  const { _id, __v, question, expected, answers, updatedAt } = doc
  return {
    id: String(_id),
    version: __v,
    question,
    expected,
    updatedAt,
    answers: answers.map((a) => ({ ...a, score: weightedScore(a.scores) })),
  }
}
