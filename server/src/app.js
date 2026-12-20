import express from 'express'
import { fileURLToPath } from 'node:url'
import cases from './routes/cases.js'
import { errorHandler } from './middleware/errors.js'

const app = express()
app.use(express.json({ limit: '512kb' }))
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api/cases', cases)
app.use(express.static(fileURLToPath(new URL('../../client/dist/', import.meta.url))))
app.use((req, res) => res.status(404).json({ error: 'Route not found' }))
app.use(errorHandler)
export default app
