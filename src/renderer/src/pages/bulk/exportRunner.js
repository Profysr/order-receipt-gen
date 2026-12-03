// Exports the selected orders one by one and reports the progress, so the
// page can show what is done and what failed.

function message(error) {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Export every job in turn.
 *
 * `exportOne(job)` returns the written file path or throws.
 * `onUpdate(job, update)` is called with the new status of each job.
 * `options.signal` stops the run: no further job is started.
 */
export async function exportRows(jobs, exportOne, onUpdate, options = {}) {
  const { signal } = options
  const results = []

  for (let index = 0; index < jobs.length; index += 1) {
    if (signal?.aborted) break
    const job = jobs[index]
    onUpdate?.(job, { status: 'exporting', index })

    try {
      const file = await exportOne(job)
      const done = { ...job, status: 'succeeded', file, error: '', index }
      results.push(done)
      onUpdate?.(job, { status: 'succeeded', file, error: '', index })
    } catch (error) {
      // The user stopped the download: the job did not fail, it was never
      // finished, so it goes back to pending.
      if (error?.name === 'AbortError') {
        onUpdate?.(job, { status: 'pending', index })
        break
      }
      const failed = { ...job, status: 'failed', file: '', error: message(error), index }
      results.push(failed)
      onUpdate?.(job, { status: 'failed', file: '', error: message(error), index })
    }
  }

  return results
}

/**
 * The jobs that failed and can be tried again.
 */
export function failedJobs(jobs) {
  return (jobs || []).filter((job) => job.status === 'failed')
}
