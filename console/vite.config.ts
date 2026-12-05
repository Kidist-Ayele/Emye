import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// Staff console: counsellors, religious leaders, and the partner (one-stop centre) inbox.
// Served at /console/ by the Go server in the demo. Not a PWA, not installable.
export default defineConfig({
  base: '/console/',
  resolve: { alias: { '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)) } },
  server: {
    port: 5174,
    proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } },
  },
  plugins: [react()],
})
