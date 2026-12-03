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

// Calls the contact handler with the given body and env (the full stub by default)
const send = (body, handlerEnv = env) =>
  handleContact(makeRequest('/api/contact', body), handlerEnv)

// Returns the JSON payload of the first EmailJS call
const sentPayload = () => JSON.parse(fetchMock.mock.calls[0][1].body)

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

  describe('invalid body', () => {
    it.each([
      ['malformed JSON', '{"name": "Ada",'],
      ['an empty body', ''],
      ['JSON null', 'null'],
    ])('rejects %s with 400', async (_, rawBody) => {
      const res = await send(rawBody)

      const body = await expectApiShape(res, { status: 400, success: false })
      expect(body.msg).toMatch(/one piece/)
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  describe('missing EmailJS env vars', () => {
    it.each(['EMAILJS_SERVICE_ID', 'EMAILJS_TEMPLATE_ID', 'EMAILJS_PUBLIC_KEY'])(
      'returns 500 without calling EmailJS when %s is unset',
      async (key) => {
        const res = await send(validBody, { ...env, [key]: undefined })

        const body = await expectApiShape(res, { status: 500, success: false })
        expect(body.msg).toMatch(GENERIC_ERROR)
        expect(res.headers.get('cache-control')).toBe('no-store')
        expect(fetchMock).not.toHaveBeenCalled()
        expect(console.error).toHaveBeenCalledWith(
          'Contact API missing env:',
          key
        )
      }
    )

    // The private key is optional, so EmailJS is still called without it
    it('omits accessToken when EMAILJS_PRIVATE_KEY is unset', async () => {
      fetchMock.mockResolvedValue(new Response('OK', { status: 200 }))

      const res = await send(validBody, { ...env, EMAILJS_PRIVATE_KEY: '' })

      await expectApiShape(res, { status: 200, success: true })
      expect(sentPayload()).not.toHaveProperty('accessToken')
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

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.emailjs.com/api/v1.0/email/send'
    )
    expect(sentPayload()).toEqual({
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

  // A provided phone number is trimmed and passed through, not replaced
  it('forwards a provided phone number trimmed', async () => {
    fetchMock.mockResolvedValue(new Response('OK', { status: 200 }))

    const res = await send({ ...validBody, phone: ' +44 20 7946 0958 ' })

    await expectApiShape(res, { status: 200, success: true })
    expect(sentPayload().template_params.phone).toBe('+44 20 7946 0958')
  })

  describe('EmailJS failure', () => {
    it.each([
      ['a 500 text body (→ 502)', 500, 'Internal error', 502, GENERIC_ERROR],
      ['a 429 text body (→ 429)', 429, 'Too many', 429, /coffee break/],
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

    // EmailJS's own 400 text is logged for the developer but never shown
    it.each([
      ['text', 'The template ID is invalid', 'The template ID is invalid'],
      [
        'JSON',
        JSON.stringify({ msg: 'Bad template params' }),
        'Bad template params',
      ],
    ])(
      'logs a 400 %s body and shows the generic message',
      async (_, upstreamBody, detail) => {
        fetchMock.mockResolvedValue(new Response(upstreamBody, { status: 400 }))

        const res = await send(validBody)

        const body = await expectApiShape(res, { status: 400, success: false })
        expect(body.msg).toMatch(GENERIC_ERROR)
        expect(body.msg).not.toContain(detail)
        expect(console.error).toHaveBeenCalledWith('EmailJS error:', 400, detail)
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
