import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, vi } from 'vitest'

// Unmount rendered components after each test (needed since Vitest globals are off)
afterEach(() => {
  cleanup()
})

// jsdom has no matchMedia; stub it so media-query code can run
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
})

// GSAP animates via requestAnimationFrame; replace it with no-op stubs
vi.mock('gsap', () => {
  // Builds a timeline stub whose methods return itself so chained calls work
  const createTimeline = () => {
    const timeline = {}
    for (const method of ['to', 'from', 'fromTo', 'set', 'add', 'call']) {
      timeline[method] = vi.fn(() => timeline)
    }
    timeline.play = vi.fn(() => timeline)
    timeline.kill = vi.fn()
    timeline.revert = vi.fn()
    return timeline
  }

  const gsap = {
    registerPlugin: vi.fn(),
    set: vi.fn(),
    to: vi.fn(),
    from: vi.fn(),
    fromTo: vi.fn(),
    timeline: vi.fn(createTimeline),
    // Runs the context callback immediately, like the real gsap.context
    context: vi.fn((fn) => {
      fn?.()
      return { revert: vi.fn(), add: vi.fn() }
    }),
    // Returns a matchMedia stub that never fires its conditions
    matchMedia: vi.fn(() => ({ add: vi.fn(), revert: vi.fn() })),
  }

  return { default: gsap, gsap }
})

vi.mock('gsap/DrawSVGPlugin', () => ({ default: {} }))

// Leaflet needs real layout and canvas; render plain divs instead
vi.mock('react-leaflet', () => {
  // Renders children inside a div tagged with the component name
  const passthrough = (name) => {
    const Component = ({ children }) =>
      createElement('div', { 'data-testid': name }, children)
    Component.displayName = name
    return Component
  }

  // Renders nothing, for layers with no testable DOM
  const Empty = () => null

  return {
    MapContainer: passthrough('MapContainer'),
    Marker: passthrough('Marker'),
    Popup: passthrough('Popup'),
    TileLayer: Empty,
    GeoJSON: Empty,
  }
})
