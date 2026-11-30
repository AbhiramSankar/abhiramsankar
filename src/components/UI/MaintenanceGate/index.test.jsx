import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MaintenanceGate from './index'
import { useUIStore } from '../../../store/ui'
import { resetUIStore } from '../../../test/utils'

vi.mock('../../../config/maintenance', () => ({
  maintenancePages: { locked: true, open: false },
}))

vi.mock('../../ComingSoon', () => ({
  default: () => <p>Coming soon stub</p>,
}))

// Renders the gate for a page name with a recognisable child
const renderGate = (page) =>
  render(
    <MaintenanceGate page={page}>
      <p>Real page</p>
    </MaintenanceGate>
  )

describe('MaintenanceGate', () => {
  beforeEach(resetUIStore)

  // A page flagged true shows ComingSoon instead of its content
  it('shows ComingSoon when the page flag is true', () => {
    renderGate('locked')

    expect(screen.getByText('Coming soon stub')).toBeInTheDocument()
    expect(screen.queryByText('Real page')).not.toBeInTheDocument()
  })

  // A page flagged false renders its children untouched
  it('shows the page when the page flag is false', () => {
    renderGate('open')

    expect(screen.getByText('Real page')).toBeInTheDocument()
    expect(screen.queryByText('Coming soon stub')).not.toBeInTheDocument()
  })

  // Unlocking maintenance lets flagged pages through
  it('shows the page when the flag is true but maintenance is unlocked', () => {
    useUIStore.setState({ isMaintenanceUnlocked: true })
    renderGate('locked')

    expect(screen.getByText('Real page')).toBeInTheDocument()
    expect(screen.queryByText('Coming soon stub')).not.toBeInTheDocument()
  })
})
