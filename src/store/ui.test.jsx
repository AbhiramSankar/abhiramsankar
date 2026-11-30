import { beforeEach, describe, expect, it } from 'vitest'
import { useUIStore } from './ui'
import { resetUIStore } from '../test/utils'

describe('useUIStore', () => {
  beforeEach(resetUIStore)

  // setNotifyContent is the toast trigger Layout listens to
  it('stores toast content and clears it with false', () => {
    const { setNotifyContent } = useUIStore.getState()
    expect(useUIStore.getState().notifyContent).toBe(false)

    setNotifyContent({ msg: 'Hi there', type: 'info' })
    expect(useUIStore.getState().notifyContent).toEqual({
      msg: 'Hi there',
      type: 'info',
    })

    setNotifyContent(false)
    expect(useUIStore.getState().notifyContent).toBe(false)
  })

  // Every route needs a sectionCount, since Layout picks its theme from it
  it('defines a sectionCount for every route', () => {
    expect(Object.keys(useUIStore.getState().sectionCount).sort()).toEqual([
      '/',
      '/about-me',
      '/contact-me',
      '/my-work',
    ])
  })
})
