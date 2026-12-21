export function validCaseParams(params, models) {
  const allowed = {
    model: models,
    status: ['pending', 'reviewed', 'flagged'],
    score: ['high', 'mid', 'low'],
  }
  const valid = new URLSearchParams(params)
  for (const [key, options] of Object.entries(allowed)) {
    for (const value of params.getAll(key)) {
      if (!options.includes(value)) valid.delete(key, value)
    }
  }
  return valid
}
