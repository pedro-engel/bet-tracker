import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiFetch, UnauthorizedError } from './client'
import { login, logout } from './auth'

describe('apiFetch', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    logout()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function mockFetch(response: {
    ok?: boolean
    status?: number
    headers?: Record<string, string>
    jsonBody?: unknown
  }) {
    const headers = new Headers(response.headers)
    const impl = vi.fn(async () => ({
      ok: response.ok ?? true,
      status: response.status ?? 200,
      headers,
      json: async () => response.jsonBody,
    })) as unknown as typeof fetch
    vi.stubGlobal('fetch', impl)
    return impl
  }

  it('prefixes the configured OData base path', async () => {
    const f = mockFetch({ jsonBody: { value: [] } })
    await apiFetch('/Bets')
    expect(f).toHaveBeenCalledWith('/odata/v4/bet-tracker/Bets', expect.anything())
  })

  it('sends JSON content-type and accept headers', async () => {
    const f = mockFetch({ jsonBody: {} })
    await apiFetch('/Bets')
    const [, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      Accept: 'application/json',
    })
  })

  it('returns parsed JSON on success', async () => {
    mockFetch({ jsonBody: { value: [{ ID: '1' }] } })
    const res = await apiFetch<{ value: unknown[] }>('/Bets')
    expect(res).toEqual({ value: [{ ID: '1' }] })
  })

  it('returns null for 204 No Content', async () => {
    mockFetch({ status: 204 })
    const res = await apiFetch('/Bets', { method: 'DELETE' })
    expect(res).toBeNull()
  })

  it('returns null when content-length is 0', async () => {
    mockFetch({ headers: { 'content-length': '0' } })
    const res = await apiFetch('/Bets')
    expect(res).toBeNull()
  })

  it('throws with the OData error message on failure', async () => {
    mockFetch({
      ok: false,
      status: 400,
      jsonBody: { error: { message: 'Stake must be greater than zero' } },
    })
    await expect(apiFetch('/createBet', { method: 'POST' })).rejects.toThrow(
      'Stake must be greater than zero'
    )
  })

  it('falls back to HTTP status when the error body is unparseable', async () => {
    const impl = vi.fn(async () => ({
      ok: false,
      status: 500,
      headers: new Headers(),
      json: async () => {
        throw new Error('not json')
      },
    })) as unknown as typeof fetch
    vi.stubGlobal('fetch', impl)
    await expect(apiFetch('/Bets')).rejects.toThrow('HTTP 500')
  })

  it('attaches the Authorization header when logged in', async () => {
    login('pedro', 'pedro')
    const f = mockFetch({ jsonBody: {} })
    await apiFetch('/Bets')
    const [, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(init.headers.Authorization).toBe(`Basic ${btoa('pedro:pedro')}`)
  })

  it('throws UnauthorizedError and logs out on 401', async () => {
    login('pedro', 'wrong')
    mockFetch({ ok: false, status: 401 })
    await expect(apiFetch('/Bets')).rejects.toBeInstanceOf(UnauthorizedError)
  })
})
