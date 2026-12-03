import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Separate from vite.config.js so tests don't start the Cloudflare Worker runtime
export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        // React app: jsdom plus the global mocks in setup.js
        extends: true,
        test: {
          name: 'ui',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.js'],
          include: ['src/**/*.test.{js,jsx}'],
        },
      },
      {
        // Worker handlers: plain functions in Node, which has Request/Response
        test: {
          name: 'worker',
          environment: 'node',
          include: ['worker/**/*.test.js'],
        },
      },
    ],
  },
})
