import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {},
  preload: {
    build: {
      lib: { formats: ['cjs'] }
    }
  },
  renderer: {
    // Inline small assets (preview logo, badge, caret) as data URIs so the
    // image export never has to fetch them over file:// in packaged builds.
    build: { assetsInlineLimit: 16384 },
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()]
  }
})
