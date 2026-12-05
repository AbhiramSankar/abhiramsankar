import { expect } from '@playwright/test'
import { maintenancePages } from '../src/config/maintenance.jsx'

// Layout shows the Loader for 1500ms, then a 1500ms exit, before the page
export const LOADER_MS = 3000

// Widest viewport that shows the top bar and hamburger menu; anything wider shows the Sidebar
export const MENU_BREAKPOINT = 800

// True when a viewport is wide enough for the Sidebar instead of the mobile menu
export const hasSidebar = (viewport) => viewport.width > MENU_BREAKPOINT

// A 1×1 transparent PNG, served in place of map tiles
const BLANK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
)

// Every route, with the page it renders and the maintenance flag that gates it
export const ROUTES = [
  { name: 'home', path: '/', gate: 'home', selector: '.homePage' },
  { name: 'about', path: '/about-me', gate: 'about', selector: 'h1:text-is("About Me")' },
  { name: 'work', path: '/my-work', gate: 'work', selector: 'h1:text-is("Work")' },
  { name: 'contact', path: '/contact-me', gate: 'contact', selector: '.contact' },
  { name: 'not-found', path: '/no-such-page', gate: null, selector: '.notFound' },
]

// True when src/config/maintenance.jsx flags the route's page as under construction
export const isGated = (route) => !!(route.gate && maintenancePages[route.gate])

// Tags a gated route's tests @wip, so test:e2e:ci skips them until the page is published
export const wipTag = (route) => (isGated(route) ? { tag: '@wip' } : {})

// Returns the selector a visitor should see on a route, honouring maintenance flags
export const expectedSelector = (route) =>
  isGated(route) ? '.comingSoon' : route.selector

// Looks up a route in ROUTES by its name
export const routeByName = (name) => ROUTES.find((route) => route.name === name)

// Serves blank map tiles so tests don't depend on OpenStreetMap
export const blockExternal = (page) =>
  page.route('**/tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: BLANK_PNG })
  )

// Waits for the Loader to come and go, then for the routed page to show
export const waitForPage = async (page) => {
  await expect(page.locator('.loaderContainer')).toBeVisible()
  await expect(page.locator('.loaderContainer')).toBeHidden()
  await expect(page.locator('.outletContainer')).toBeVisible()
}

// Collects console errors and uncaught exceptions raised by the page
export const trackErrors = (page) => {
  const errors = []
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}
