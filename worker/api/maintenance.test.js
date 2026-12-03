import { describe, expect, it } from 'vitest'
import maintenanceUnlocked from './maintenance'
import { expectApiShape, makeRequest } from '../test/utils'

const env = { CONSTRUCTION_PWD: 'open-sesame' }

// Calls the unlock handler with the given body and the stub env
const unlock = (body) =>
  maintenanceUnlocked(makeRequest('/api/maintenance/unlock', body), env)

describe('POST /api/maintenance/unlock', () => {
  it.each([
    ['the correct password', { pwd: 'open-sesame' }, 200, true],
    ['a wrong password', { pwd: 'let-me-in' }, 401, false],
    ['no password', {}, 400, false],
    ['a body that is not JSON', '{not json', 400, false],
  ])('answers %s with %i', async (_, body, status, success) => {
    const res = await unlock(body)

    await expectApiShape(res, { status, success })
    expect(res.headers.get('cache-control')).toBe('no-store')
  })
})
