// State for the export of the selected orders: pick the folder once, export
// every order into it and keep track of what is done and what failed.
import { useCallback, useRef, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { exportFileName, exportOrderImage } from '../../invoice/exportImage.jsx'
import { failedJobs } from './exportRunner.js'
import { runBatchExport } from './runBatch.js'
import { finishJob, reportJob, startJob, useActiveJob } from './jobRegistry.js'

export function useExport(api) {
  const jobsRef = useRef([])
  const batchRef = useRef(null)
  // The download that is running. It belongs to the app, not to this page, so
  // it keeps running when the page is left.
  const jobRef = useRef(null)
  const stoppedRef = useRef(false)
  const [queue, setQueue] = useState([])
  const [status, setStatus] = useState('idle') // idle | exporting | done
  const [current, setCurrent] = useState(0)
  const [directory, setDirectory] = useState('')
  const activeJob = useActiveJob()

  const publish = useCallback(() => {
    setQueue(jobsRef.current.map((job) => ({ ...job })))
  }, [])

  const exportOne = useCallback(
    async (job, target, signal = null) => {
      const blob = await exportOrderImage(job.entry, { signal })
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
    async (jobs, target, batchId = null, signal = null) => {
      const result = await runBatchExport({
        api,
        jobs,
        exportOne: (job) => exportOne(job, target, signal),
        onUpdate: (job, update) => {
          const index = jobsRef.current.findIndex((item) => item.rowNumber === job.rowNumber)
          if (index >= 0) jobsRef.current[index] = { ...jobsRef.current[index], ...update }
          if (update.status === 'exporting' && index >= 0) setCurrent(index + 1)
          publish()
          const running = jobRef.current
          if (running) {
            reportJob(running, {
              current: update.status === 'exporting' ? update.index + 1 : running.current,
              succeeded: update.status === 'succeeded' ? running.succeeded + 1 : running.succeeded,
              failed: update.status === 'failed' ? running.failed + 1 : running.failed
            })
          }
        },
        batchId,
        signal
      })

      if (result.batchId) {
        batchRef.current = { id: result.batchId, number: result.batchNumber }
      }
      return result
    },
    [api, exportOne, publish]
  )

  // The batch counts what the whole run did, so a retry updates the same
  // batch instead of counting only the retried rows. A download the user
  // stopped never finished, so it is not a completed batch.
  const updateBatchProgress = useCallback(async () => {
    const batch = batchRef.current
    if (!batch?.id) return
    const succeeded = jobsRef.current.filter((job) => job.status === 'succeeded').length
    const failed = jobsRef.current.filter((job) => job.status === 'failed').length
    const stopped = stoppedRef.current
    const batchStatus = stopped
      ? succeeded === 0
        ? 'failed'
        : 'partially_failed'
      : failed === 0
        ? 'completed'
        : succeeded === 0
          ? 'failed'
          : 'partially_failed'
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

      // Only one download runs at a time, so a second one is refused instead
      // of adding load in the background.
      const job = startJob({ label: 'Writing previews', total: rows.length })
      if (!job) {
        notifications.show({
          color: 'yellow',
          title: 'A download is already running',
          message: 'Stop it from the sidebar before starting another one.'
        })
        return
      }
      jobRef.current = job
      stoppedRef.current = false

      try {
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
          result = await run(jobsRef.current, picked.directory, null, job.controller.signal)
          stoppedRef.current = job.controller.signal.aborted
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
        const saved = jobsRef.current.filter((row) => row.status === 'succeeded').length
        const stopped = stoppedRef.current
        notifications.show({
          color: stopped ? 'yellow' : failed ? 'red' : 'green',
          title: stopped
            ? 'Download stopped'
            : failed
              ? 'Export finished with errors'
              : 'Images exported',
          message: failed
            ? `${saved} of ${jobsRef.current.length} saved to ${picked.directory}`
            : `${saved} images saved to ${picked.directory}`
        })

        return result
      } finally {
        finishJob(job)
        jobRef.current = null
      }
    },
    [api, publish, run, updateBatchProgress]
  )

  /**
   * Export the failed orders again, into the same folder.
   */
  const retryFailed = useCallback(async () => {
    const failed = failedJobs(jobsRef.current)
    if (!failed.length || !directory) return

    const job = startJob({ label: 'Retrying failed previews', total: failed.length })
    if (!job) {
      notifications.show({
        color: 'yellow',
        title: 'A download is already running',
        message: 'Stop it from the sidebar before starting another one.'
      })
      return
    }
    jobRef.current = job
    stoppedRef.current = false

    try {
      setStatus('exporting')
      try {
        await run(failed, directory, batchRef.current?.id || null, job.controller.signal)
        stoppedRef.current = job.controller.signal.aborted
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
      const stopped = stoppedRef.current
      notifications.show({
        color: stopped ? 'yellow' : stillFailed ? 'red' : 'green',
        title: stopped
          ? 'Download stopped'
          : stillFailed
            ? 'Some images still failed'
            : 'Images exported',
        message: stillFailed
          ? `${stillFailed} of ${failed.length} still failed`
          : `${failed.length} images saved to ${directory}`
      })
    } finally {
      finishJob(job)
      jobRef.current = null
    }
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
    busy: Boolean(activeJob),
    exportOrders,
    retryFailed
  }
}
