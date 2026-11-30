import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Contact from './index'
import { handleContact } from '../../services/apiStore'
import { useUIStore } from '../../store/ui'
import { resetUIStore } from '../../test/utils'

vi.mock('../../services/apiStore', () => ({
  handleContact: vi.fn(),
  verifyMaintPwd: vi.fn(),
}))

// The Leaflet map isn't under test here
vi.mock('../UI/Map', () => ({ default: () => null }))

const VALID = {
  Name: 'Ada Lovelace',
  Email: 'ada@example.com',
  'Phone (optional)': '',
  Subject: 'Hello',
  'Enter your message here': 'Loved the portfolio.',
}

// Fills the form fields by placeholder, then submits it
const submitForm = async (values) => {
  for (const [placeholder, value] of Object.entries(values)) {
    fireEvent.change(screen.getByPlaceholderText(placeholder), {
      target: { value },
    })
  }
  await act(async () => {
    fireEvent.submit(
      screen.getByRole('button', { name: /send/i }).closest('form')
    )
  })
}

// Reads the toast content that Contact last sent to the store
const notifyContent = () => useUIStore.getState().notifyContent

describe('Contact form', () => {
  beforeEach(() => {
    resetUIStore()
    vi.mocked(handleContact).mockReset()
    render(<Contact />)
  })

  describe('validation', () => {
    // Blank or whitespace-only required fields are rejected before any API call
    it('rejects missing required fields', async () => {
      await submitForm({ ...VALID, Subject: '   ' })

      expect(notifyContent()).toEqual({
        msg: 'A few required fields are still missing. Mind filling them in?',
        type: 'error',
      })
      expect(handleContact).not.toHaveBeenCalled()
    })

    // A malformed email is rejected before any API call
    it('rejects an invalid email', async () => {
      await submitForm({ ...VALID, Email: 'ada@example' })

      expect(notifyContent()).toEqual({
        msg:
          'That email address looks a little suspicious. Mind checking it once more?',
        type: 'error',
      })
      expect(handleContact).not.toHaveBeenCalled()
    })
  })

  describe('/api/contact', () => {
    // A valid form is sent in the Worker's shape while the button shows progress
    it('sends the form data and shows SENDING... while waiting', async () => {
      vi.mocked(handleContact).mockReturnValue(new Promise(() => {}))
      await submitForm(VALID)

      expect(handleContact).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone: '',
        sub: 'Hello',
        msg: 'Loved the portfolio.',
      })
      expect(screen.getByText('SENDING...')).toBeInTheDocument()
    })

    // A successful send shows the server's message and clears the form
    it('shows a success toast and resets the form', async () => {
      vi.mocked(handleContact).mockResolvedValue({
        success: true,
        msg: 'Message sent!',
      })
      await submitForm(VALID)

      await waitFor(() =>
        expect(notifyContent()).toEqual({
          msg: 'Message sent!',
          type: 'success',
        })
      )
      expect(screen.getByPlaceholderText('Name')).toHaveValue('')
      expect(screen.getByText('SEND')).toBeInTheDocument()
    })

    // A rejected request surfaces the Worker's msg as an error toast
    it('shows the API error message when the request fails', async () => {
      vi.mocked(handleContact).mockRejectedValue({
        response: { data: { success: false, msg: 'Whoa, slow down!' } },
      })
      await submitForm(VALID)

      await waitFor(() =>
        expect(notifyContent()).toEqual({
          msg: 'Whoa, slow down!',
          type: 'error',
        })
      )
    })
  })
})
