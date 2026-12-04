import { expect, test } from '@playwright/test'
import {
  ROUTES,
  blockExternal,
  expectedSelector,
  trackErrors,
  waitForPage,
} from './utils'

test.describe('routes', () => {
  for (const route of ROUTES) {
    // Each route shows the Loader, then its page (or ComingSoon when gated)
    test(`${route.path} loads after the Loader`, async ({ page }) => {
      const errors = trackErrors(page)
      await blockExternal(page)

      await page.goto(route.path)
      await waitForPage(page)

      await expect(page.locator(expectedSelector(route)).first()).toBeVisible()
      expect(errors).toEqual([])
    })
  }
})
