import { Router, text } from 'express'
import * as cases from '../controllers/cases.js'
const router = Router()
router.route('/').get(cases.list).post(cases.create)
router.post('/import', text({ type: 'text/csv', limit: '1mb' }), cases.importCases)
router.get('/export', cases.exportCases)
router.route('/:id').put(cases.update).delete(cases.remove)
export default router
