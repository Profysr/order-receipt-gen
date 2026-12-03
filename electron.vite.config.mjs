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
    build: {
      assetsInlineLimit: 16384,
      rollupOptions: {
        // preview.html is the hidden window the main process photographs.
        input: {
          index: resolve('src/renderer/index.html'),
          preview: resolve('src/renderer/preview.html')
        }
      }
    },
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()]
  }
})
