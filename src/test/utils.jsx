import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { useUIStore } from '../store/ui'

// Layout shows the Loader for 1500ms, then a 1500ms exit, before the page
export const LOADER_MS = 3000

const initialUIState = useUIStore.getState()

// Renders a UI tree inside a MemoryRouter that starts at the given path
export const renderAt = (path, ui) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>)

// Advances fake timers past Layout's Loader so the routed page is shown
export const skipLoader = () => {
  act(() => {
    vi.advanceTimersByTime(LOADER_MS)
  })
}

// Restores the UI store to its initial state and clears its persisted copy
export const resetUIStore = () => {
  useUIStore.setState(initialUIState, true)
  sessionStorage.clear()
}
