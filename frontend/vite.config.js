import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Same-origin development proxy. Preserve /api/parcel, and relay legacy service paths.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/analyze': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/safety': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/surroundings': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
