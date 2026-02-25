import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/ClaudeCodeTest/',
  server: {
    port: 5173,
  },
  build: {
    outDir: '../docs',
    emptyOutDir: true,
  },
})
