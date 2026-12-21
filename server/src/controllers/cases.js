import TestCase from '../models/TestCase.js'
import { cleanCase, cleanUpdate, presentCase, badRequest, weights, failures } from '../domain/evaluation.js'
import { readCsv, writeCsv } from '../domain/csv.js'

const allCases = () => TestCase.find().sort({ updatedAt: -1, _id: -1 }).lean()
export async function list(req, res) {
  const items = await allCases()
  res.json({ cases: items.map(presentCase), weights, failures })
}
export async function create(req, res) {
  const item = await TestCase.create(cleanCase(req.body))
  res.status(201).json(presentCase(item.toObject()))
}

function revision(req) {
  const version = req.body?.version
  if (!Number.isSafeInteger(version) || version < 0)
    throw badRequest('Provide the version of the case you opened.')
  return { _id: req.params.id, __v: version }
}
async function missingOrStale(id, res) {
  if (await TestCase.exists({ _id: id }))
    return res.status(409).json({ error: 'Case changed in another window. Reload before editing.' })
  res.status(404).json({ error: 'Case no longer exists. Reload the page.' })
}
export async function update(req, res) {
  const filter = revision(req)
  const previous = await TestCase.findOne(filter).lean()
  if (!previous) return missingOrStale(req.params.id, res)
  const item = await TestCase.findOneAndUpdate(
    filter,
    { $set: cleanUpdate(previous, req.body), $inc: { __v: 1 } },
    { returnDocument: 'after', runValidators: true },
  ).lean()
  if (!item) return missingOrStale(req.params.id, res)
  res.json(presentCase(item))
}
export async function remove(req, res) {
  const item = await TestCase.findOneAndDelete(revision(req))
  if (!item) return missingOrStale(req.params.id, res)
  res.status(204).end()
}
export async function importCases(req, res) {
  const cases = readCsv(req.body)
  const existing = await TestCase.exists({ question: { $in: cases.map((c) => c.question) } })
  if (existing)
    return res
      .status(409)
      .json({ error: 'A question already exists. Import only new questions. No rows added.' })
  const saved = await TestCase.insertMany(cases)
  res.status(201).json(saved.map((doc) => presentCase(doc.toObject())))
}
export async function exportCases(req, res) {
  res
    .attachment('evalforge-results.csv')
    .type('text/csv')
    .send(writeCsv(await allCases()))
}
