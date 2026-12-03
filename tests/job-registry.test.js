import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  finishJob,
  reportJob,
  startJob,
  stopJob,
  subscribe
} from '../src/renderer/src/pages/bulk/jobRegistry.js'

test('only one download runs at a time', () => {
  const first = startJob({ label: 'Writing previews', total: 3 })
  assert.ok(first)
  assert.equal(startJob({ label: 'Downloading batch', total: 1 }), null)

  finishJob(first)
  const second = startJob({ label: 'Downloading batch', total: 1 })
  assert.ok(second)
  finishJob(second)
})

test('a subscriber hears the progress and the end', () => {
  const seen = []
  const unsubscribe = subscribe((job) => seen.push(job ? job.current : null))

  const job = startJob({ label: 'Writing previews', total: 2 })
  reportJob(job, { current: 1 })
  reportJob(job, { current: 2 })
  finishJob(job)
  unsubscribe()

  assert.deepEqual(seen, [null, 0, 1, 2, null])
})

test('stopping a download aborts it and says so', () => {
  const job = startJob({ label: 'Writing previews', total: 1 })
  assert.equal(job.controller.signal.aborted, false)

  stopJob(job)
  assert.equal(job.controller.signal.aborted, true)

  const states = []
  subscribe((current) => states.push(current ? current.stopping : null))
  finishJob(job)

  assert.deepEqual(states, [true, null])
})
