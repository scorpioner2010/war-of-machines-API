import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
const apiTarget = process.env.RAV_API_PROXY_TARGET ?? 'http://localhost:5220'
const apiPaths = ['/auth', '/site-data', '/vehicles', '/user-vehicles', '/players', '/maps', '/leaderboard']

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: Object.fromEntries(apiPaths.map((path) => [path, { target: apiTarget, changeOrigin: false }])),
  },
})
