import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { renderAt, resetUIStore, skipLoader } from './test/utils'

describe('App routes', () => {
  beforeEach(() => {
    resetUIStore()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // Any unknown path falls through to the NotFound page inside Layout
  it('renders NotFound for an unknown path', () => {
    renderAt('/does-not-exist', <App />)
    skipLoader()

    expect(
      screen.getByText('How did you end up getting here?')
    ).toBeInTheDocument()
    expect(screen.getByText('BACK TO HOME')).toBeInTheDocument()
  })
})
