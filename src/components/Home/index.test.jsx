import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Home from './index'
import { useUIStore } from '../../store/ui'
import { resetUIStore } from '../../test/utils'

// Home swaps the letter class after the intro animation finishes
const LETTER_SWAP_MS = 5100

// Returns every animated letter span inside the main heading
const getLetters = () =>
  screen.getByRole('heading', { level: 1 }).querySelectorAll('span > span')

describe('Home', () => {
  beforeEach(resetUIStore)

  // Renders the intro heading, tagline, bio and initials images
  it('renders the intro content', () => {
    render(<Home />)

    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent("Hello. I'mbhiramankar,")
    expect(heading).toHaveTextContent('Full-Stack Developer.')
    expect(
      screen.getByRole('heading', { level: 2, name: /software engineering/i })
    ).toBeInTheDocument()
    expect(screen.getByText(/I build production web/)).toBeInTheDocument()
    expect(screen.getAllByAltText('initials')).toHaveLength(2)
  })

  // Both CTAs point at the links held in the UI store
  it('links the CTAs to the resume and portfolio from the store', () => {
    render(<Home />)
    const { resumeLink, portfolioLink } = useUIStore.getState()

    expect(screen.getByRole('link', { name: 'QUICK OVERVIEW' })).toHaveAttribute(
      'href',
      resumeLink
    )
    expect(screen.getByRole('link', { name: 'VIEW FULL CV' })).toHaveAttribute(
      'href',
      portfolioLink
    )
  })

  // CTAs open off-site in a new tab without exposing window.opener
  it('opens the CTAs in a new tab safely', () => {
    render(<Home />)

    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  // CTAs follow store updates instead of keeping the first value
  it('updates the CTA links when the store links change', () => {
    render(<Home />)

    act(() => {
      useUIStore.setState({
        resumeLink: 'https://example.com/resume',
        portfolioLink: 'https://example.com/cv',
      })
    })

    expect(screen.getByRole('link', { name: 'QUICK OVERVIEW' })).toHaveAttribute(
      'href',
      'https://example.com/resume'
    )
    expect(screen.getByRole('link', { name: 'VIEW FULL CV' })).toHaveAttribute(
      'href',
      'https://example.com/cv'
    )
  })

  describe('AnimatedLetters class switch', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    // Letters start as textAnimate and switch to textAnimateHover at 5.1s
    it('swaps textAnimate for textAnimateHover after the intro', () => {
      render(<Home />)
      const letters = getLetters()

      expect(letters).toHaveLength(43)
      for (const letter of letters) {
        expect(letter).toHaveClass('textAnimate')
      }

      act(() => {
        vi.advanceTimersByTime(LETTER_SWAP_MS - 1)
      })
      expect(letters[0]).toHaveClass('textAnimate')

      act(() => {
        vi.advanceTimersByTime(1)
      })
      for (const letter of getLetters()) {
        expect(letter).toHaveClass('textAnimateHover')
        expect(letter).not.toHaveClass('textAnimate')
      }
    })

    // Each word's letters continue the delay index from the previous word
    it('gives letters sequential delay classes', () => {
      render(<Home />)
      const letters = getLetters()

      expect(letters[0]).toHaveClass('_7')
      expect(letters[0]).toHaveTextContent('H')
      expect(letters[letters.length - 1]).toHaveClass('_51')
      expect(letters[letters.length - 1]).toHaveTextContent('.')
    })
  })
})
