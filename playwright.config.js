import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const baseURL = `http://localhost:${PORT}`

// E2E runs against the production build served by vite preview (with the Worker)
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'html' : 'list',
  // Readable baselines, e.g. e2e/__screenshots__/win32/home-375.png
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{arg}{ext}',
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: {
    command: `yarn build && yarn preview --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: 'visual.spec.js',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testIgnore: 'visual.spec.js',
      use: { ...devices['iPhone 13'], browserName: 'chromium' },
    },
    {
      name: 'tablet',
      testIgnore: 'visual.spec.js',
      use: { ...devices['iPad Mini'], browserName: 'chromium' },
    },
    {
      // Sets its own viewport per test, so it runs once rather than per device
      name: 'screenshots',
      testMatch: 'visual.spec.js',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
