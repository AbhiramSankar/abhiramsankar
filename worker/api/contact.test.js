import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import handleContact from './contact'
import { expectApiShape, makeRequest } from '../test/utils'

const env = {
  EMAILJS_SERVICE_ID: 'svc',
  EMAILJS_TEMPLATE_ID: 'tpl',
  EMAILJS_PUBLIC_KEY: 'pub',
  EMAILJS_PRIVATE_KEY: 'priv',
}

const validBody = {
  name: ' Ada ',
  email: ' ada@example.com ',
  phone: '',
  sub: ' Hello ',
  msg: ' Nice portfolio ',
}

const GENERIC_ERROR = /between here and the inbox/

let fetchMock

// Calls the contact handler with the given body and the stub env
const send = (body) => handleContact(makeRequest('/api/contact', body), env)

describe('POST /api/contact', () => {
  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('validation', () => {
    it.each([
      ['name', undefined],
      ['name', '   '],
      ['email', undefined],
      ['email', '   '],
      ['sub', undefined],
      ['sub', '   '],
      ['msg', undefined],
      ['msg', '   '],
    ])('rejects %s = %j with 400', async (field, value) => {
      const res = await send({ ...validBody, [field]: value })

      const body = await expectApiShape(res, { status: 400, success: false })
      expect(body.msg).toMatch(/required fields/)
      expect(fetchMock).not.toHaveBeenCalled()
      expect(console.error).not.toHaveBeenCalled()
    })

    // A syntactically wrong email is caught before EmailJS is called
    it('rejects a malformed email with 400', async () => {
      const res = await send({ ...validBody, email: 'ada@example' })

      const body = await expectApiShape(res, { status: 400, success: false })
      expect(body.msg).toMatch(/email address/)
      expect(fetchMock).not.toHaveBeenCalled()
      expect(console.error).not.toHaveBeenCalled()
    })
  })

  // Bots that fill the hidden field get a fake success and no email is sent
  it('fakes success for the honeypot without calling EmailJS', async () => {
    const res = await send({ ...validBody, website: 'spam.example' })

    const body = await expectApiShape(res, { status: 200, success: true })
    expect(body.msg).toMatch(/sent successfully/)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })

  // A valid form is forwarded to EmailJS with env IDs and trimmed fields
  it('sends trimmed fields to EmailJS and reports success', async () => {
    fetchMock.mockResolvedValue(new Response('OK', { status: 200 }))

    const res = await send(validBody)

    await expectApiShape(res, { status: 200, success: true })
    expect(res.headers.get('cache-control')).toBe('no-store')

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.emailjs.com/api/v1.0/email/send')
    expect(JSON.parse(init.body)).toEqual({
      service_id: 'svc',
      template_id: 'tpl',
      user_id: 'pub',
      accessToken: 'priv',
      template_params: {
        name: 'Ada',
        email: 'ada@example.com',
        phone: 'Not provided',
        subject: 'Hello',
        message: 'Nice portfolio',
      },
    })
  })

  describe('EmailJS failure', () => {
    it.each([
      ['a 500 text body (→ 502)', 500, 'Internal error', 502, GENERIC_ERROR],
      ['a 429 text body (→ 429)', 429, 'Too many', 429, /coffee break/],
      [
        'a 400 text body (→ 400)',
        400,
        'The template ID is invalid',
        400,
        /^The template ID is invalid$/,
      ],
      [
        'a 400 JSON body (→ 400)',
        400,
        JSON.stringify({ msg: 'Bad template params' }),
        400,
        /^Bad template params$/,
      ],
      ['a 400 empty body (→ 400)', 400, '', 400, GENERIC_ERROR],
    ])(
      'handles %s',
      async (_, upstreamStatus, upstreamBody, status, expectedMsg) => {
        fetchMock.mockResolvedValue(
          new Response(upstreamBody, { status: upstreamStatus })
        )

        const res = await send(validBody)

        const body = await expectApiShape(res, { status, success: false })
        expect(body.msg).toMatch(expectedMsg)
        expect(res.headers.get('cache-control')).toBe('no-store')
      }
    )

    // A network failure never reaches a status, so it falls back to 500
    it('returns 500 when fetch itself rejects', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'))

      const res = await send(validBody)

      const body = await expectApiShape(res, { status: 500, success: false })
      expect(body.msg).toMatch(GENERIC_ERROR)
    })
  })
})
