import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportRows, failedJobs } from '../src/renderer/src/pages/bulk/exportRunner.js'

const jobs = [
  { rowNumber: 2, trackingId: 'AAA' },
  { rowNumber: 3, trackingId: 'BBB' },
  { rowNumber: 4, trackingId: 'CCC' }
]

test('every job is exported and gets a status', async () => {
  const updates = []
  const results = await exportRows(
    jobs,
    async (job) => `C:\\out\\${job.trackingId}.jpg`,
    (job, update) => updates.push([job.trackingId, update.status])
  )

  assert.equal(results.length, 3)
  assert.deepEqual(
    results.map((result) => result.status),
    ['succeeded', 'succeeded', 'succeeded']
  )
  assert.equal(results[0].file, 'C:\\out\\AAA.jpg')
  assert.deepEqual(updates, [
    ['AAA', 'exporting'],
    ['AAA', 'succeeded'],
    ['BBB', 'exporting'],
    ['BBB', 'succeeded'],
    ['CCC', 'exporting'],
    ['CCC', 'succeeded']
  ])
})

test('a failing job keeps its error and the rest still run', async () => {
  const results = await exportRows(jobs, async (job) => {
    if (job.trackingId === 'BBB') throw new Error('The image was not written.')
    return `C:\\out\\${job.trackingId}.jpg`
  })

  assert.deepEqual(
    results.map((result) => result.status),
    ['succeeded', 'failed', 'succeeded']
  )
  assert.equal(results[1].error, 'The image was not written.')
  assert.equal(results[1].file, '')
})

test('only the failed jobs are offered for a retry', async () => {
  const results = await exportRows(jobs, async (job) => {
    if (job.trackingId === 'BBB') throw new Error('nope')
    return 'ok'
  })

  assert.deepEqual(
    failedJobs(results).map((job) => job.trackingId),
    ['BBB']
  )
})

test('a stopped download does not start the next job', async () => {
  const controller = new AbortController()
  const started = []

  const results = await exportRows(
    jobs,
    async (job) => {
      started.push(job.trackingId)
      if (job.trackingId === 'AAA') controller.abort()
      return `C:\\out\\${job.trackingId}.jpg`
    },
    undefined,
    { signal: controller.signal }
  )

  assert.deepEqual(started, ['AAA'])
  assert.equal(results.length, 1)
  assert.equal(results[0].status, 'succeeded')
})

test('a job that was stopped stays pending instead of failing', async () => {
  const updates = []

  const results = await exportRows(
    jobs,
    async (job) => {
      if (job.trackingId === 'AAA') {
        throw new DOMException('The download was stopped.', 'AbortError')
      }
      return `C:\\out\\${job.trackingId}.jpg`
    },
    (job, update) => updates.push([job.trackingId, update.status])
  )

  assert.equal(results.length, 0)
  assert.deepEqual(updates, [
    ['AAA', 'exporting'],
    ['AAA', 'pending']
  ])
})
