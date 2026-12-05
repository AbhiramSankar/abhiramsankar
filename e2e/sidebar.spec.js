import { expect, test } from '@playwright/test'
import {
  MENU_BREAKPOINT,
  blockExternal,
  expectedSelector,
  hasSidebar,
  routeByName,
  waitForPage,
} from './utils'

// Sidebar nav order, ending back on Home so every link is clicked from another page
const NAV_ORDER = ['about', 'work', 'contact', 'home'].map(routeByName)

// The Sidebar's nav link for a route (icon-only, so matched by href)
const navLink = (page, route) =>
  page.locator(`.navBar nav a[href="${route.path}"]`)

test.beforeEach(async ({ page }) => {
  await blockExternal(page)
  await page.goto('/')
  await waitForPage(page)
})

test.describe('desktop sidebar', () => {
  test.skip(
    ({ viewport }) => !hasSidebar(viewport),
    `the sidebar only shows above ${MENU_BREAKPOINT}px`
  )

  // Each nav link routes to its page, through the Loader, and becomes active
  test('nav links route to each page', async ({ page }) => {
    for (const route of NAV_ORDER) {
      await navLink(page, route).click()

      await expect(page).toHaveURL(route.path)
      await waitForPage(page)
      await expect(page.locator(expectedSelector(route)).first()).toBeVisible()
      await expect(navLink(page, route)).toHaveClass(/active/)
    }
  })

  // The logo link returns to Home from another page
  test('logo links back to Home', async ({ page }) => {
    await navLink(page, routeByName('contact')).click()
    await waitForPage(page)

    await page.locator('.navBar .logo').click()

    await expect(page).toHaveURL('/')
    await waitForPage(page)
    await expect(
      page.locator(expectedSelector(routeByName('home'))).first()
    ).toBeVisible()
  })
})

test.describe('mobile menu', () => {
  test.skip(
    ({ viewport }) => hasSidebar(viewport),
    `the menu only shows at ${MENU_BREAKPOINT}px and below`
  )

  // The hamburger opens the nav, a link routes, and the close icon hides it again
  test('opens, navigates and closes', async ({ page }) => {
    const nav = page.locator('.navBar nav')
    const contact = routeByName('contact')
    await expect(nav).toBeHidden()

    await page.locator('.hamburgerIcon').click()
    await expect(nav).toHaveClass(/mobileShow/)
    for (const route of NAV_ORDER) {
      await expect(navLink(page, route)).toBeVisible()
    }

    await navLink(page, contact).click()
    await expect(page).toHaveURL(contact.path)
    await waitForPage(page)
    await expect(page.locator(expectedSelector(contact)).first()).toBeVisible()

    await page.locator('.closeIcon').click()
    await expect(nav).toHaveClass(/closeAnim/)
    await expect(nav).toBeHidden()
  })
})
