import { test as base, expect } from '@playwright/test'

// Persisted shape of useUIStore (src/store/ui.jsx): sessionStorage, partialized to isMaintenanceUnlocked
const UNLOCK_KEY = 'portfolioMaintenece'
const UNLOCK_VALUE = JSON.stringify({
  state: { isMaintenanceUnlocked: true },
  version: 0,
})

// A test whose page boots with maintenance already unlocked, so gated pages show their real content
export const test = base.extend({
  // Seeds the unlocked state before every document load, then hands the page to the test
  // (Playwright's `use` callback is named `provide` so the React hooks lint rule doesn't misfire)
  page: async ({ page }, provide) => {
    await page.addInitScript(
      ([key, value]) => sessionStorage.setItem(key, value),
      [UNLOCK_KEY, UNLOCK_VALUE]
    )
    await provide(page)
  },
})

export { expect }
