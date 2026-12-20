export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 11000)
    return res
      .status(409)
      .json({
        error: 'This question already exists. Refresh and add a response to the existing case.',
      })
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
  if (error.status === 413) return res.status(413).json({ error: 'File or request is too large.' })
  if (error.name === 'CastError') return res.status(400).json({ error: 'Invalid case ID.' })
  if (error.status === 400) return res.status(400).json({ error: error.message })
  console.error(error.name)
  res.status(500).json({ error: 'Could not complete request. Check database connectivity.' })
}
