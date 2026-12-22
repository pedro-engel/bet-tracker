import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getAuthHeader, isLoggedIn, login, logout, onAuthChange } from './auth'

describe('local auth', () => {
  beforeEach(() => {
    logout()
  })

  it('starts logged out', () => {
    expect(isLoggedIn()).toBe(false)
    expect(getAuthHeader()).toBeNull()
  })

  it('builds a Basic auth header on login', () => {
    login('pedro', 'pedro')
    expect(isLoggedIn()).toBe(true)
    expect(getAuthHeader()).toBe(`Basic ${btoa('pedro:pedro')}`)
  })

  it('clears the header on logout', () => {
    login('pedro', 'pedro')
    logout()
    expect(isLoggedIn()).toBe(false)
    expect(getAuthHeader()).toBeNull()
  })

  it('notifies subscribers on login and logout', () => {
    const listener = vi.fn()
    const unsub = onAuthChange(listener)
    login('pedro', 'x')
    logout()
    expect(listener).toHaveBeenCalledTimes(2)
    unsub()
    login('pedro', 'x')
    expect(listener).toHaveBeenCalledTimes(2) // no longer notified
  })

  it('does not persist credentials to localStorage', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    login('pedro', 'secret')
    expect(setItem).not.toHaveBeenCalled()
    setItem.mockRestore()
  })
})
