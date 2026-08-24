import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@statistics': path.resolve(__dirname, '../statistics/src'),
    },
  },
  server: {
    fs: {
      allow: ['..'],
    },
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },
})
