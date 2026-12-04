import { expect, test } from '@playwright/test'
import { ROUTES, blockExternal, expectedSelector } from './utils'

// Widths for the responsive baselines: phone, tablet, desktop
const WIDTHS = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]

// Covers the Loader (3s), then Home's letter swap (5.1s) and GSAP logo fade (ends 8s after mount)
const SETTLE_MS = 15_000

for (const viewport of WIDTHS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport })

    for (const route of ROUTES) {
      // Full-page baseline of what a visitor sees, once timers and animations settle
      test(route.name, async ({ page }) => {
        await page.clock.install()
        await blockExternal(page)

        await page.goto(route.path)
        await page.clock.runFor(SETTLE_MS)
        await expect(page.locator(expectedSelector(route)).first()).toBeVisible()

        await expect(page).toHaveScreenshot(
          `${route.name}-${viewport.width}.png`,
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
