// State for the export of the selected orders: pick the folder once, export
// every order into it and keep track of what is done and what failed.
import { useCallback, useRef, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { exportFileName, exportOrderImage } from '../../invoice/exportImage.jsx'
import { failedJobs } from './exportRunner.js'
import { runBatchExport } from './runBatch.js'

export function useExport(api) {
  const jobsRef = useRef([])
  const batchRef = useRef(null)
  const [queue, setQueue] = useState([])
  const [status, setStatus] = useState('idle') // idle | exporting | done
  const [current, setCurrent] = useState(0)
  const [directory, setDirectory] = useState('')

  const publish = useCallback(() => {
    setQueue(jobsRef.current.map((job) => ({ ...job })))
  }, [])

  const exportOne = useCallback(
    async (job, target) => {
      const blob = await exportOrderImage(job.entry)
      const result = await api.exportImage({
        bytes: new Uint8Array(await blob.arrayBuffer()),
        name: exportFileName(job.entry),
        directory: target
      })
      if (!result || result.canceled) throw new Error('The image was not written.')
      return result.path
    },
    [api]
  )

  const run = useCallback(
    async (jobs, target, batchId = null) => {
      const result = await runBatchExport({
        api,
        jobs,
        exportOne: (job) => exportOne(job, target),
        onUpdate: (job, update) => {
          const index = jobsRef.current.findIndex((item) => item.rowNumber === job.rowNumber)
          if (index >= 0) jobsRef.current[index] = { ...jobsRef.current[index], ...update }
          if (update.status === 'exporting' && index >= 0) setCurrent(index + 1)
          publish()
        },
        batchId
      })

      if (result.batchId) {
        batchRef.current = { id: result.batchId, number: result.batchNumber }
      }
      return result
    },
    [api, exportOne, publish]
  )

  // The batch counts what the whole run did, so a retry updates the same
  // batch instead of counting only the retried rows.
  const updateBatchProgress = useCallback(async () => {
    const batch = batchRef.current
    if (!batch?.id) return
    const succeeded = jobsRef.current.filter((job) => job.status === 'succeeded').length
    const failed = jobsRef.current.filter((job) => job.status === 'failed').length
    const batchStatus = failed === 0 ? 'completed' : succeeded === 0 ? 'failed' : 'partially_failed'
    await api.updateBatchProgress({
      batchId: batch.id,
      status: batchStatus,
      successfulExports: succeeded,
      failedExports: failed
    })
  }, [api])

  /**
   * Export the given validation rows: pick the folder, then export one by one.
   */
  const exportOrders = useCallback(
    async (rows) => {
      if (!rows?.length) return
      const picked = await api.pickExportFolder()
      if (!picked || picked.canceled || !picked.directory) return

      setDirectory(picked.directory)
      jobsRef.current = rows.map((row) => ({
        rowNumber: row.rowNumber,
        trackingId: row.entry?.trackingId || '',
        entry: row.entry,
        dbId: row.dbId,
        status: 'pending',
        file: '',
        error: ''
      }))
      publish()
      setCurrent(0)
      setStatus('exporting')
      batchRef.current = null

      let result = null
      try {
        result = await run(jobsRef.current, picked.directory)
        await updateBatchProgress()
      } catch (error) {
        notifications.show({
          color: 'red',
          title: 'Export failed',
          message: error instanceof Error ? error.message : String(error)
        })
      } finally {
        setStatus('done')
      }

      const failed = failedJobs(jobsRef.current).length
      const saved = jobsRef.current.length - failed
      notifications.show({
        color: failed ? 'red' : 'green',
        title: failed ? 'Export finished with errors' : 'Images exported',
        message: failed
          ? `${saved} of ${jobsRef.current.length} saved to ${picked.directory}`
          : `${saved} images saved to ${picked.directory}`
      })

      return result
    },
    [api, publish, run, updateBatchProgress]
  )

  /**
   * Export the failed orders again, into the same folder.
   */
  const retryFailed = useCallback(async () => {
    const failed = failedJobs(jobsRef.current)
    if (!failed.length || !directory) return

    setStatus('exporting')
    try {
      await run(failed, directory, batchRef.current?.id || null)
      await updateBatchProgress()
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Export failed',
        message: error instanceof Error ? error.message : String(error)
      })
    } finally {
      setStatus('done')
    }

    const stillFailed = failedJobs(jobsRef.current).length
    notifications.show({
      color: stillFailed ? 'red' : 'green',
      title: stillFailed ? 'Some images still failed' : 'Images exported',
      message: stillFailed
        ? `${stillFailed} of ${failed.length} still failed`
        : `${failed.length} images saved to ${directory}`
    })
  }, [directory, run, updateBatchProgress])

  const succeeded = queue.filter((job) => job.status === 'succeeded').length
  const failed = queue.filter((job) => job.status === 'failed').length

  return {
    status,
    queue,
    current,
    total: queue.length,
    succeeded,
    failed,
    progress: queue.length ? Math.round(((succeeded + failed) / queue.length) * 100) : 0,
    directory,
    exportOrders,
    retryFailed
  }
}
