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

export function configPath(defaultUserData) {
  return join(defaultUserData, CONFIG_FILE)
}

// Returns the user-chosen data root, or undefined when nothing was configured
// or the stored file is missing/corrupt.
export function readConfiguredRoot(defaultUserData) {
  const file = configPath(defaultUserData)
  if (!existsSync(file)) return undefined
  try {
    const { dataRoot } = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof dataRoot === 'string' && dataRoot) return dataRoot
  } catch {
    // Corrupt or unreadable config — fall back to the default.
  }
  return undefined
}

// Persists the user-chosen data root.
export function writeConfiguredRoot(defaultUserData, root) {
  writeFileSync(configPath(defaultUserData), JSON.stringify({ dataRoot: root }), 'utf8')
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
