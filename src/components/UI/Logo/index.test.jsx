import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import gsap from 'gsap'
import Logo from './index'

describe('Logo (smoke test)', () => {
  // Proves jsdom, RTL, asset/SCSS imports and the GSAP mock all work together
  it('renders and runs its GSAP setup without crashing', () => {
    render(<Logo />)

    expect(screen.getByAltText('AS')).toBeInTheDocument()
    expect(gsap.context).toHaveBeenCalled()
    expect(gsap.matchMedia).toHaveBeenCalled()
  })
})
