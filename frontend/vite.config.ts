/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    css: true,
    coverage: {
      exclude: ['src/main.tsx', 'eslint.config.js', 'vite.config.ts', 'tailwind.config.js', 'postcss.config.js', 'src/tests/**', 'dist/**', 'public/**'],
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
