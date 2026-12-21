import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import app from '../src/app.js'
import TestCase from '../src/models/TestCase.js'

test(
  'real MongoDB: create, review, stale update, import, export, delete',
  { skip: !process.env.TEST_MONGODB_URI },
  async (t) => {
    // A unique disposable database keeps test writes away from the workspace.
    const dbName = 'evalforge_test_' + randomUUID().replaceAll('-', '')
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName, serverSelectionTimeoutMS: 5000 })
    t.after(async () => {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase()
      await mongoose.disconnect()
    })
    await TestCase.init()
    const server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(() => server.close())
    const base = 'http://127.0.0.1:' + server.address().port + '/api/cases'
    const send = (method, path, data) =>
      fetch(base + path, {
        method,
        headers: { 'Content-Type': typeof data === 'string' ? 'text/csv' : 'application/json' },
        body: typeof data === 'string' ? data : JSON.stringify(data),
      })
    const input = {
      question: 'Capital of India?',
      expected: 'New Delhi',
      answers: [{ model: 'A', response: 'Mumbai' }],
    }
    const created = await send('POST', '', input)
    assert.equal(created.status, 201)
    const item = await created.json()
    const path = '/' + item.id
    assert.equal(item.answers[0].score, null)
    assert.equal((await send('POST', '', input)).status, 409)
    item.answers[0].scores = { correctness: 1, relevance: 4, completeness: 2 }
    item.answers[0].failure = 'Incorrect'
    item.answers[0].notes = 'Wrong city'
    item.answers[0].score = 5
    const updated = await send('PUT', path, item)
    assert.equal(updated.status, 200)
    const saved = await updated.json()
    assert.equal(saved.answers[0].score, 2.1)
    assert.equal((await send('PUT', path, item)).status, 409)
    assert.equal((await send('DELETE', path, item)).status, 409)
    assert.equal((await send('PUT', '/not-an-id', item)).status, 400)
    const imported = await send(
      'POST',
      '/import',
      'question,expected,model,response\nTwo plus two?,4,A,4\nTwo plus two?,4,B,Four',
    )
    assert.equal(imported.status, 201)
    assert.equal((await imported.json())[0].answers.length, 2)
    assert.equal(
      (await send('POST', '/import', 'question,expected\nNew,Answer\nTwo plus two?,4')).status,
      409,
    )
    assert.equal(
      (await send('POST', '/import', 'question,expected\nGood,Valid\nMissing,')).status,
      400,
    )
    const list = await (await fetch(base)).json()
    assert.equal(list.cases.length, 2)
    assert.deepEqual(
      list.cases.find((c) => c.id === item.id),
      saved,
    )
    const csv = await (await fetch(base + '/export')).text()
    assert.match(csv, /Incorrect/)
    const corrected = { ...saved, answers: [{ ...saved.answers[0], response: 'New Delhi' }] }
    const conflict = { ...corrected.answers[0], notes: 'Fresh review' }
    assert.equal((await send('PUT', path, { ...corrected, answers: [conflict] })).status, 400)
    const pending = await (await send('PUT', path, corrected)).json()
    assert.deepEqual(pending.answers[0], {
      model: 'A', response: 'New Delhi', scores: null, score: null, failure: '', notes: '',
    })
    assert.equal((await send('PUT', path, saved)).status, 409)
    const refreshed = await (await fetch(base)).json()
    assert.deepEqual(refreshed.cases.find((c) => c.id === item.id), pending)
    assert.doesNotMatch(await (await fetch(base + '/export')).text(), /Incorrect|Wrong city/)
    pending.answers[0].scores = { correctness: 5, relevance: 5, completeness: 5 }
    const reviewed = await (await send('PUT', path, pending)).json()
    assert.equal(reviewed.answers[0].score, 5)
    assert.equal((await send('DELETE', path, reviewed)).status, 204)
    assert.equal((await send('DELETE', path, saved)).status, 404)
    assert.equal(await TestCase.countDocuments(), 1)
  },
)
