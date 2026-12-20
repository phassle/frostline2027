const assert = require('node:assert/strict')
const test = require('node:test')
const { enqueue, refundLast, advance } = require('./client/training-rules.js')

const cost = [70, 210]
const names = { 6: 'Barracks', 7: 'Factory' }
const barracks = { id: 'barracks' }, factory = { id: 'factory' }
const producer = kind => kind ? factory : barracks
const rules = { cost, names, producer }

test('insufficient funds do not debit or create an order', () => {
  const state = { cash: 69, jobs: [] }
  assert.equal(enqueue(state, 0, { ...rules, producer: () => assert.fail('checked before funds') }), 'Insufficient funds')
  assert.deepEqual(state, { cash: 69, jobs: [] })
})

test('refund cancels the last order at full cost, and an empty refund is a no-op', () => {
  const state = { cash: 280, jobs: [] }
  assert.equal(enqueue(state, 0, rules), undefined)
  assert.equal(enqueue(state, 1, rules), undefined)
  assert.deepEqual(state, { cash: 0, jobs: [{ k: 0, time: 3 }, { k: 1, time: 7 }] })
  refundLast(state, cost)
  assert.deepEqual(state, { cash: 210, jobs: [{ k: 0, time: 3 }] })
  refundLast(state, cost)
  refundLast(state, cost)
  assert.deepEqual(state, { cash: 280, jobs: [] })
})

test('two factions train, spend and refund independently', () => {
  const blue = { cash: 100, jobs: [] }
  const red = { cash: 250, jobs: [] }
  enqueue(blue, 0, rules)
  enqueue(red, 1, rules)
  assert.deepEqual(blue, { cash: 30, jobs: [{ k: 0, time: 3 }] })
  assert.deepEqual(red, { cash: 40, jobs: [{ k: 1, time: 7 }] })
  assert.deepEqual(advance(blue.jobs, { dt: 3, grid: 0, producer }), { kind: 0, building: barracks })
  refundLast(red, cost)
  assert.deepEqual(blue, { cash: 30, jobs: [] })
  assert.deepEqual(red, { cash: 250, jobs: [] })
})

test('a producer is required; the queue limit does not debit', () => {
  const state = { cash: 1000, jobs: Array.from({ length: 12 }, () => ({ k: 0, time: 3 })) }
  assert.equal(enqueue(state, 1, { ...rules, producer: () => null }), 'Build a Factory first')
  assert.equal(enqueue(state, 1, rules), 'Queue full')
  assert.equal(state.cash, 1000)
  assert.equal(state.jobs.length, 12)
})

test('only the first buildable order advances; negative power quarters progress', () => {
  const jobs = [{ k: 1, time: 7 }, { k: 0, time: 3 }, { k: 0, time: 3 }]
  const rifleOnly = kind => kind ? null : barracks
  assert.equal(advance(jobs, { dt: 4, grid: -1, producer: rifleOnly }), undefined)
  assert.deepEqual(jobs.map(job => job.time), [7, 2, 3])
  assert.deepEqual(advance(jobs, { dt: 2, grid: 0, producer: rifleOnly }), { kind: 0, building: barracks })
  assert.deepEqual(jobs.map(job => job.time), [7, 3])
})
