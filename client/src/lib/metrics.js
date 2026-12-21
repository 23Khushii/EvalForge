export function caseStatus(answers) {
  if (!answers.length) return 'No responses'
  const reviewed = answers.filter((a) => a.score != null).length
  if (!reviewed) return 'Pending'
  return reviewed === answers.length ? 'Reviewed' : 'In review'
}

export function average(answers) {
  const scored = answers.filter((a) => a.score != null)
  if (!scored.length) return null
  return (scored.reduce((total, a) => total + a.score, 0) / scored.length).toFixed(1)
}
export function matches(item, filters) {
  const query = filters.search.toLowerCase().trim()
  const shared = [item.question, item.expected].some((s) => s.toLowerCase().includes(query))
  const matchesText = (a) =>
    shared || [a.model, a.response, a.notes].some((s) => s.toLowerCase().includes(query))
  if (!item.answers.length)
    return shared && !filters.model && !filters.score && !filters.status
  return item.answers.some(
    (a) =>
      matchesText(a) &&
      (!filters.model || a.model === filters.model) &&
      (!filters.status ||
        (filters.status === 'flagged'
          ? !!a.failure
          : filters.status === (a.score == null ? 'pending' : 'reviewed'))) &&
      (!filters.score ||
        (a.score != null &&
          (filters.score === 'high'
            ? a.score >= 4
            : filters.score === 'mid'
              ? a.score >= 3 && a.score < 4
              : a.score < 3))),
  )
}
