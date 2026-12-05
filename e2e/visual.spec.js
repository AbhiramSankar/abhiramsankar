import { expect, test } from '@playwright/test'
import { ROUTES, blockExternal, expectedSelector } from './utils'
import { VIEWPORTS } from './viewports'

// Covers the Loader (3s), then Home's letter swap (5.1s) and GSAP logo fade (ends 8s after mount)
const SETTLE_MS = 15_000

for (const { name, width, height } of VIEWPORTS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } })

    for (const route of ROUTES) {
      // Full-page baseline of what a visitor sees, once timers and animations settle
      test(route.name, async ({ page }) => {
        await page.clock.install()
        await blockExternal(page)

        await page.goto(route.path)
        await page.clock.runFor(SETTLE_MS)
        await expect(page.locator(expectedSelector(route)).first()).toBeVisible()

        await expect(page).toHaveScreenshot(
          `${route.name}-${name}.png`,
          {
            fullPage: true,
            animations: 'disabled',
            mask: [page.locator('.leaflet-container')],
          }
        )
      })
    }
  })
}
