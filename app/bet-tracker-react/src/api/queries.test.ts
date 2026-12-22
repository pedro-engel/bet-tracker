import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchBetsPage, type ServerBetFilters } from './queries'

describe('fetchBetsPage', () => {
  beforeEach(() => vi.restoreAllMocks())
  afterEach(() => vi.unstubAllGlobals())

  function mockFetch(body: unknown) {
    const impl = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => body,
    })) as unknown as typeof fetch
    vi.stubGlobal('fetch', impl)
    return impl
  }

  function calledUrl(f: unknown): string {
    return (f as ReturnType<typeof vi.fn>).mock.calls[0][0] as string
  }

  const BANKROLL = '77777777-0000-0000-0000-000000000001'

  it('requests $top/$skip/$count and returns bets + total', async () => {
    const f = mockFetch({ value: [{ ID: 'b1' }], '@odata.count': 42 })
    const page = await fetchBetsPage({ bankrollId: BANKROLL }, { top: 2, skip: 4 })

    const url = calledUrl(f)
    expect(url).toContain('$top=2')
    expect(url).toContain('$skip=4')
    expect(url).toContain('$count=true')
    expect(page.bets).toHaveLength(1)
    expect(page.total).toBe(42)
  })

  it('builds a combined, escaped $filter', async () => {
    const f = mockFetch({ value: [], '@odata.count': 0 })
    const filters: ServerBetFilters = {
      bankrollId: BANKROLL,
      result: 'PENDING',
      betType: 'SINGLE',
    }
    await fetchBetsPage(filters, { top: 50, skip: 0 })

    const url = decodeURIComponent(calledUrl(f))
    expect(url).toContain(`bankroll_ID eq '${BANKROLL}'`)
    expect(url).toContain("result eq 'PENDING'")
    expect(url).toContain("betType eq 'SINGLE'")
    expect(url).toContain(' and ')
  })

  it('omits $filter when no filters are given', async () => {
    const f = mockFetch({ value: [], '@odata.count': 0 })
    await fetchBetsPage({}, { top: 50, skip: 0 })
    expect(calledUrl(f)).not.toContain('filter')
  })

  it('rejects a malformed bankroll id before issuing a request', async () => {
    const f = mockFetch({ value: [] })
    await expect(
      fetchBetsPage({ bankrollId: "x' or 1=1" }, { top: 50, skip: 0 })
    ).rejects.toThrow(/invalid id/i)
    expect(f).not.toHaveBeenCalled()
  })

  it('defaults total to 0 when @odata.count is absent', async () => {
    mockFetch({ value: [{ ID: 'b1' }] })
    const page = await fetchBetsPage({}, { top: 50, skip: 0 })
    expect(page.total).toBe(0)
  })
})
