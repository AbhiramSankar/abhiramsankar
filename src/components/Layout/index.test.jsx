import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import Layout from './index'
import { useUIStore } from '../../store/ui'
import { renderAt, resetUIStore, skipLoader } from '../../test/utils'

const LOADER_TEXT = 'Abhiram is Searching...'

// Renders Layout with a stub page on every route, starting at the given path
const renderLayout = (path) =>
  renderAt(
    path,
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<p>Page content</p>} />
        <Route path="*" element={<p>Page content</p>} />
      </Route>
    </Routes>
  )

// Returns the wrapper whose class carries the red or white theme
const outlet = () =>
  screen.getByText('Page content').closest('.outletContainer')

describe('Layout', () => {
  beforeEach(() => {
    resetUIStore()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // The Loader covers each route change for about 3s before the page shows
  it('shows the Loader first, then the page', () => {
    renderLayout('/')

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument()
    expect(screen.queryByText('Page content')).not.toBeInTheDocument()

    skipLoader()

    expect(screen.getByText('Page content')).toBeInTheDocument()
    expect(screen.queryByText(LOADER_TEXT)).not.toBeInTheDocument()
  })

  describe('sectionCount theme', () => {
    // Odd counts, even counts and unknown routes each map to a theme
    it.each([
      ['an odd count', '/my-work', 3, 'tagThemeRed'],
      ['an even count', '/my-work', 2, 'tagThemeWhite'],
      ['a count of 0', '/my-work', 0, 'tagThemeRed'],
      ['a route with no count', '/nowhere', undefined, 'tagThemeRed'],
    ])('uses the right theme for %s', (_label, path, count, theme) => {
      if (count !== undefined) {
        useUIStore.setState((state) => ({
          sectionCount: { ...state.sectionCount, [path]: count },
        }))
      }
      renderLayout(path)
      skipLoader()

      expect(outlet()).toHaveClass(theme)
    })
  })

  // setNotifyContent from the store is what makes a toast appear
  it('shows a toast when the store gets notify content', () => {
    renderLayout('/')
    skipLoader()

    act(() => {
      useUIStore
        .getState()
        .setNotifyContent({ msg: 'Toast works!', type: 'success' })
    })
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText('Toast works!')).toBeInTheDocument()
  })
})
