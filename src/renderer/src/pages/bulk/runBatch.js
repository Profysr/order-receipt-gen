// Runs one export batch: saves every order to the database, writes its preview
// and records the batch, so the whole batch can be downloaded again later.
// Pure: no React, no Electron.
import { draftToPayload } from '../../../../shared/order.js'
import { exportRows } from './exportRunner.js'

/**
 * The number shown in the history: date, time and milliseconds, so two runs
 * in the same second still differ.
 */
export function makeBatchNumber(date = new Date()) {
  const pad = (value, length = 2) => String(value).padStart(length, '0')
  return [
    'BATCH',
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`,
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`,
    pad(date.getMilliseconds(), 3)
  ].join('-')
}

/**
 * Export every job in turn.
 *
 * `exportOne(job)` saves the order and writes its preview; it returns the
 * written file path or throws. `onUpdate(job, update)` is called with the new
 * status of each job. `api` is the preload bridge: saveOrder, createBatch and
 * linkBatchOrders.
 *
 * The order is saved before its preview is written, so a saved order is part
 * of the batch even when its preview failed.
 *
 * `signal` stops the run: no further order is saved or written.
 *
 * Returns { batchId, batchNumber, orderIds, succeeded, failed }. With a
 * `batchId` the orders are added to that batch instead of a new one.
 */
export async function runBatchExport({ api, jobs, exportOne, onUpdate, batchId = null, signal = null }) {
  const orderIds = []

  const results = await exportRows(
    jobs,
    async (job) => {
      const saved = await api.saveOrder(draftToPayload(job.entry, job.dbId))
      const orderId = saved?.order?.id
      if (!orderId) throw new Error('The order was not saved.')
      orderIds.push(orderId)
      return exportOne(job)
    },
    onUpdate,
    { signal }
  )

  const succeeded = results.filter((result) => result.status === 'succeeded').length
  const failed = results.length - succeeded

  let targetBatchId = batchId
  let batchNumber = ''
  if (targetBatchId) {
    await api.linkBatchOrders({ batchId: targetBatchId, orderIds })
  } else if (orderIds.length) {
    batchNumber = makeBatchNumber()
    const batch = await api.createBatch({ batchNumber, orderIds })
    targetBatchId = batch?.id || null
    batchNumber = batch?.batchNumber || batchNumber
  }

  return { batchId: targetBatchId, batchNumber, orderIds, succeeded, failed }
}
