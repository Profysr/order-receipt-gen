// The preview download that is running right now.
//
// The registry lives outside React, so a download survives the page that
// started it and stays visible from the sidebar. Only one download runs at a
// time: a second one is refused instead of piling load on the renderer.
import { useEffect, useState } from 'react'

let active = null
let nextId = 0
const listeners = new Set()

function snapshot() {
  return active ? { ...active } : null
}

function emit() {
  const current = snapshot()
  listeners.forEach((listener) => listener(current))
}

/**
 * Listen to the running download. The listener is called right away with the
 * current state. Returns the unsubscribe function.
 */
export function subscribe(listener) {
  listeners.add(listener)
  listener(snapshot())
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The download that is running, or null. Re-renders when it changes.
 */
export function useActiveJob() {
  const [job, setJob] = useState(snapshot)
  useEffect(() => subscribe(setJob), [])
  return job
}

/**
 * Reserve the download slot. Returns null when a download is already running.
 */
export function startJob({ label, total = 0 }) {
  if (active) return null
  nextId += 1
  active = {
    id: nextId,
    label,
    total,
    current: 0,
    succeeded: 0,
    failed: 0,
    stopping: false,
    controller: new AbortController()
  }
  emit()
  return active
}

/**
 * Report what the download has done so far.
 */
export function reportJob(job, update) {
  if (!active || active.id !== job.id) return null
  Object.assign(active, update)
  emit()
  return snapshot()
}

/**
 * Ask the download to stop. It ends after the image being written is done.
 */
export function stopJob(job) {
  if (!active || active.id !== job.id) return
  active.stopping = true
  active.controller.abort()
  emit()
}

/**
 * Give the download slot back.
 */
export function finishJob(job) {
  if (!active || active.id !== job.id) return
  active = null
  emit()
}
