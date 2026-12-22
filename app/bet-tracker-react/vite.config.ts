import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev server + build config. Test config lives in vitest.config.ts.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/odata': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
    },
  },
})
