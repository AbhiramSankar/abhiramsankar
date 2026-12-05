import { test as visitorTest } from '@playwright/test'
import { expect, test as unlockedTest } from './fixtures'
import {
  ROUTES,
  blockExternal,
  isGated,
  trackErrors,
  waitForPage,
  wipTag,
} from './utils'

for (const route of ROUTES) {
  // Gated pages are unlocked and tagged @wip; published pages are loaded as a visitor would
  const test = isGated(route) ? unlockedTest : visitorTest

  test.describe('routes', () => {
    // Each route shows the Loader, then its real content, with no console errors
    test(`${route.path} renders its content`, wipTag(route), async ({ page }) => {
      const errors = trackErrors(page)
      await blockExternal(page)

      await page.goto(route.path)
      await waitForPage(page)

      await expect(page.locator(route.selector).first()).toBeVisible()
      expect(errors).toEqual([])
    })
  })
}
