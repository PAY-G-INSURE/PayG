import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [react()],
    base: env.VITE_APP_BASE_PATH || '/',
    server: {
      proxy: {
        '/api': 'http://localhost:5000',
        '/health': 'http://localhost:5000',
      },
    },
  }
})
