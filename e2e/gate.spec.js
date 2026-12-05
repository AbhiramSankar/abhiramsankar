import { expect, test } from '@playwright/test'
import {
  ROUTES,
  blockExternal,
  isGated,
  trackErrors,
  waitForPage,
} from './utils'

// Generated from src/config/maintenance.jsx, so publishing a page removes its test automatically
const GATED = ROUTES.filter(isGated)

test.describe('maintenance gate', () => {
  for (const route of GATED) {
    // A visitor who hasn't unlocked sees ComingSoon instead of the page's content
    test(`${route.path} shows ComingSoon while flagged`, async ({ page }) => {
      const errors = trackErrors(page)
      await blockExternal(page)

      await page.goto(route.path)
      await waitForPage(page)

      await expect(page.locator('.comingSoon')).toBeVisible()
      await expect(page.locator(route.selector)).toHaveCount(0)
      expect(errors).toEqual([])
    })
  }
})
