// Remembers where the user wants their orders and images stored.
//
// The pointer file lives in Electron's default userData folder, which is
// always known, so there is no chicken-and-egg problem: the app can find the
// configured data root before it opens the database. The default location
// itself (app.getPath('userData')) is used when nothing was configured, so
// existing users keep working exactly as before.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const CONFIG_FILE = 'data-location.json'
const BULK_IMAGES_DIR = 'bulk-images'

export function configPath(defaultUserData) {
  return join(defaultUserData, CONFIG_FILE)
}

function readConfig(defaultUserData) {
  const file = configPath(defaultUserData)
  if (!existsSync(file)) return {}
  try {
    const config = JSON.parse(readFileSync(file, 'utf8'))
    return config && typeof config === 'object' && !Array.isArray(config) ? config : {}
  } catch {
    // Corrupt or unreadable config — use the defaults.
    return {}
  }
}

function writeConfig(defaultUserData, values) {
  writeFileSync(
    configPath(defaultUserData),
    JSON.stringify({ ...readConfig(defaultUserData), ...values }),
    'utf8'
  )
}

// Returns the user-chosen data root, or undefined when nothing was configured
// or the stored file is missing/corrupt.
export function readConfiguredRoot(defaultUserData) {
  const { dataRoot } = readConfig(defaultUserData)
  if (typeof dataRoot === 'string' && dataRoot) return dataRoot
  return undefined
}

// Persists the user-chosen data root without losing the other settings.
export function writeConfiguredRoot(defaultUserData, root) {
  writeConfig(defaultUserData, { dataRoot: root })
}

// The folder holding source images referenced by the bulk-order template.
export function readConfiguredBulkImageRoot(defaultUserData) {
  const { bulkImageRoot } = readConfig(defaultUserData)
  if (typeof bulkImageRoot === 'string' && bulkImageRoot) return bulkImageRoot
  return undefined
}

export function writeConfiguredBulkImageRoot(defaultUserData, root) {
  writeConfig(defaultUserData, { bulkImageRoot: root })
}

// The default source-image folder lives beside the app's other data.
export function defaultBulkImageRoot(dataRoot) {
  return join(dataRoot, BULK_IMAGES_DIR)
}

// Uses the configured source-image folder when it is usable; otherwise creates
// and returns the default folder under the current data location.
export function resolveBulkImageRoot(defaultUserData, dataRoot) {
  const configured = readConfiguredBulkImageRoot(defaultUserData)
  if (configured && isUsableDirectory(configured)) return configured

  const fallback = defaultBulkImageRoot(dataRoot)
  mkdirSync(fallback, { recursive: true })
  return fallback
}

// Resolves the folder the app will actually use: the configured root when it
// exists or can be created, otherwise the default userData folder. The folder
// is created if missing so the database and image stores can initialize.
export function resolveDataRoot(defaultUserData) {
  const configured = readConfiguredRoot(defaultUserData)
  if (configured && isUsableDirectory(configured)) return configured
  mkdirSync(defaultUserData, { recursive: true })
  return defaultUserData
}

function isUsableDirectory(path) {
  try {
    mkdirSync(path, { recursive: true })
    return true
  } catch {
    return false
  }
}
