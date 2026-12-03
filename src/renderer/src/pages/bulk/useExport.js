// State for the export of the selected orders: pick the folder once, export
// every order into it and keep track of what is done and what failed.
import { useCallback, useRef, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { exportFileName, exportOrderImage } from '../../invoice/exportImage.jsx'
import { exportRows, failedJobs } from './exportRunner.js'

export function useExport(api) {
  const jobsRef = useRef([])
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
    async (jobs, target) => {
      await exportRows(
        jobs,
        (job) => exportOne(job, target),
        (job, update) => {
          const index = jobsRef.current.findIndex((item) => item.rowNumber === job.rowNumber)
          if (index >= 0) jobsRef.current[index] = { ...jobsRef.current[index], ...update }
          if (update.status === 'exporting') setCurrent(update.index + 1)
          publish()
        }
      )
    },
    [exportOne, publish]
  )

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
        status: 'pending',
        file: '',
        error: ''
      }))
      publish()
      setCurrent(0)
      setStatus('exporting')

      try {
        await run(jobsRef.current, picked.directory)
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
    },
    [api, publish, run]
  )

  /**
   * Export the failed orders again, into the same folder.
   */
  const retryFailed = useCallback(async () => {
    const failed = failedJobs(jobsRef.current)
    if (!failed.length || !directory) return

    setStatus('exporting')
    try {
      await run(failed, directory)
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
  }, [directory, run])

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
