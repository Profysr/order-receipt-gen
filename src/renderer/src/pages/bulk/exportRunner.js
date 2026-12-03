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
 */
export async function exportRows(jobs, exportOne, onUpdate) {
  const results = []

  for (let index = 0; index < jobs.length; index += 1) {
    const job = jobs[index]
    onUpdate?.(job, { status: 'exporting', index })

    try {
      const file = await exportOne(job)
      const done = { ...job, status: 'succeeded', file, error: '', index }
      results.push(done)
      onUpdate?.(job, { status: 'succeeded', file, error: '', index })
    } catch (error) {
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
