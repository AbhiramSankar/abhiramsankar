import { expect } from 'vitest'

// Builds a POST Request for a handler; strings are sent as-is (for bad JSON)
export const makeRequest = (path, body) =>
  new Request(`https://portfolio.test${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

// Asserts the status and the exact { success, msg } contract, returning the body
export const expectApiShape = async (res, { status, success }) => {
  expect(res.status).toBe(status)

  const body = await res.json()
  expect(Object.keys(body).sort()).toEqual(['msg', 'success'])
  expect(body.success).toBe(success)
  expect(body.msg).toEqual(expect.any(String))
  expect(body.msg.trim()).not.toBe('')
  return body
}
