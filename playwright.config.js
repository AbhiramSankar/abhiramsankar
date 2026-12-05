import { defineConfig, devices } from '@playwright/test'
import { viewportByName } from './e2e/viewports.js'

const PORT = 4173
const baseURL = `http://localhost:${PORT}`

// A Chromium project for the functional specs at one target viewport
const functional = (name, viewport, touch = false) => ({
  name,
  testIgnore: 'visual.spec.js',
  use: {
    ...devices['Desktop Chrome'],
    viewport: viewportByName(viewport),
    ...(touch && { isMobile: true, hasTouch: true }),
  },
})

// E2E runs against the production build served by vite preview (with the Worker)
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'html' : 'list',
  // Readable baselines, e.g. e2e/__screenshots__/win32/home-mobile1-portrait.png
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
  // Functional specs run on 5 of the 15 targets, covering both layouts and the 800px edge;
  // visual.spec.js screenshots all 15 (see e2e/viewports.js)
  projects: [
    functional('desktop', 'desktop2'), // 1524x864, Sidebar
    functional('mobile', 'mobile1-portrait', true), // 360x800, top bar
    functional('mobile-landscape', 'mobile1-landscape', true), // 800x360, top bar, on the breakpoint
    functional('tablet', 'tablet1-portrait', true), // 768x1024, top bar
    functional('tablet-landscape', 'tablet1-landscape', true), // 1024x768, Sidebar on touch
    {
      // Sets its own viewport per test, so it runs once rather than per device
      name: 'screenshots',
      testMatch: 'visual.spec.js',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
