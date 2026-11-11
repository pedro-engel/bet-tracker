import { describe, it, expect } from 'vitest'
import type { Bet, Bankroll } from '../api/types'
import {
  betProfit,
  computeDashboardStats,
} from './betStats'

// Fixed-value helpers — deterministic, no faker
const mkBet = (overrides: Partial<Bet>): Bet => ({
  ID: 'b1',
  betType: 'SINGLE',
  stake: 10,
  totalOdds: 2,
  potentialReturn: 20,
  result: 'WIN',
  placedAt: '2026-01-01T10:00:00Z',
  settledAt: '2026-01-01T12:00:00Z',
  ...overrides,
})

const mkBankroll = (overrides: Partial<Bankroll>): Bankroll => ({
  ID: 'br1',
  name: 'Test',
  currency: 'EUR',
  ...overrides,
})

// ─── betProfit ───────────────────────────────────────────────────────────────

describe('betProfit', () => {
  it('WIN → potentialReturn − stake', () => {
    expect(betProfit(mkBet({ stake: 10, potentialReturn: 25, result: 'WIN' }))).toBe(15)
  })

  it('LOSS → −stake', () => {
    expect(betProfit(mkBet({ stake: 10, result: 'LOSS' }))).toBe(-10)
  })

  it('HALF_WIN → (potentialReturn − stake) / 2', () => {
    expect(betProfit(mkBet({ stake: 10, potentialReturn: 30, result: 'HALF_WIN' }))).toBe(10)
  })

  it('HALF_LOSS → −stake / 2', () => {
    expect(betProfit(mkBet({ stake: 10, result: 'HALF_LOSS' }))).toBe(-5)
  })

  it('VOID → 0', () => {
    expect(betProfit(mkBet({ result: 'VOID' }))).toBe(0)
  })

  it('CANCELLED → 0', () => {
    expect(betProfit(mkBet({ result: 'CANCELLED' }))).toBe(0)
  })

  it('PENDING → null', () => {
    expect(betProfit(mkBet({ result: 'PENDING' }))).toBeNull()
  })

  it('no settledAt → null (treated as unsettled)', () => {
    expect(betProfit(mkBet({ result: 'WIN', settledAt: undefined }))).toBeNull()
  })
})

// ─── computeDashboardStats – KPIs ────────────────────────────────────────────

describe('computeDashboardStats – KPIs', () => {
  it('counts only settled bets in period', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: '2026-10-20T10:00:00Z', settledAt: '2026-10-20T12:00:00Z' }),
      mkBet({ ID: 'b2', stake: 10, result: 'LOSS', placedAt: '2026-10-21T10:00:00Z', settledAt: '2026-10-21T12:00:00Z' }),
      mkBet({ ID: 'b3', stake: 5, result: 'PENDING', placedAt: '2026-10-22T10:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.kpis.betCount).toBe(2)       // PENDING excluded
    expect(stats.kpis.profit).toBe(0)          // +10 WIN, -10 LOSS = 0
  })

  it('ROI = profit / totalStake, guarded against divide-by-zero', () => {
    const stats = computeDashboardStats([], null, { dateFrom: null, dateTo: null })
    expect(stats.kpis.roi).toBe(0)             // empty → no NaN
  })

  it('ROI computed correctly for settled bets', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 25, result: 'WIN', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    // profit = 15, stake = 10, roi = 1.5
    expect(stats.kpis.roi).toBeCloseTo(1.5)
  })

  it('progression uses bankroll capitals when both present', () => {
    const bankroll = mkBankroll({ initialCapital: 1000, currentCapital: 1150 })
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, bankroll, { dateFrom: null, dateTo: null })
    expect(stats.kpis.progression).toBe(150)   // 1150 − 1000
  })

  it('progression falls back to sum of settled deltas when bankroll capitals missing', () => {
    const bankroll = mkBankroll({ initialCapital: undefined, currentCapital: undefined })
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', stake: 5, result: 'LOSS', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, bankroll, { dateFrom: null, dateTo: null })
    expect(stats.kpis.progression).toBe(5)     // +10 − 5 = 5
  })

  it('dateFrom filters out bets older than cutoff date', () => {
    // within = 3 days after cutoff (2026-10-20); older = 3 days before cutoff
    const within = '2026-10-24T00:00:00Z'
    const older  = '2026-10-17T00:00:00Z'
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: within, settledAt: within }),
      mkBet({ ID: 'b2', stake: 10, result: 'LOSS', placedAt: older, settledAt: older }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: '2026-10-20', dateTo: null })
    expect(stats.kpis.betCount).toBe(1)
  })
})

// ─── computeDashboardStats – Breakdowns ──────────────────────────────────────

describe('computeDashboardStats – breakdowns', () => {
  it('tipster breakdown: one row per tipster, sorted bleeders first', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', tipster: { ID: 't1', name: 'Alice' }, placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', stake: 10, result: 'LOSS', tipster: { ID: 't2', name: 'Bob' }, placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const rows = stats.breakdowns.tipster
    // Bob (−10) should come before Alice (+10) — bleeders first
    expect(rows[0].key).toBe('t2')
    expect(rows[1].key).toBe('t1')
    expect(rows[0].profit).toBe(-10)
    expect(rows[1].profit).toBe(10)
  })

  it('betType breakdown: one row per betType', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', betType: 'SINGLE', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', stake: 5, result: 'LOSS', betType: 'MULTIPLE', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const keys = stats.breakdowns.betType.map(r => r.key)
    expect(keys).toContain('SINGLE')
    expect(keys).toContain('MULTIPLE')
  })

  it('championship breakdown: MULTIPLE bet counted under each distinct championship', () => {
    const bets: Bet[] = [
      mkBet({
        ID: 'b1',
        stake: 10,
        potentialReturn: 30,
        result: 'WIN',
        betType: 'MULTIPLE',
        placedAt: '2026-01-01T10:00:00Z',
        settledAt: '2026-01-01T12:00:00Z',
        selections: [
          { ID: 's1', pick: 'X', odds: 2, result: 'WIN', competition: { ID: 'c1', name: 'Liga A', sport: '', country: '' } },
          { ID: 's2', pick: 'Y', odds: 3, result: 'WIN', competition: { ID: 'c2', name: 'Liga B', sport: '', country: '' } },
        ],
      }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const champs = stats.breakdowns.championship
    const keys = champs.map(r => r.key)
    // MULTIPLE bet profit (+20) must appear once per championship
    expect(keys).toContain('c1')
    expect(keys).toContain('c2')
    const a = champs.find(r => r.key === 'c1')!
    const b = champs.find(r => r.key === 'c2')!
    expect(a.profit).toBe(20)  // overcount is expected
    expect(b.profit).toBe(20)
    // top-level KPI profit counts each bet ONCE
    expect(stats.kpis.profit).toBe(20)
  })

  it('missing competition → "—" bucket with label "Sem campeonato"', () => {
    const bets: Bet[] = [
      mkBet({
        ID: 'b1',
        stake: 10,
        result: 'LOSS',
        betType: 'SINGLE',
        placedAt: '2026-01-01T10:00:00Z',
        settledAt: '2026-01-01T12:00:00Z',
        selections: [
          { ID: 's1', pick: 'X', odds: 2, result: 'LOSS' },
        ],
      }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const row = stats.breakdowns.championship.find(r => r.key === '—')
    expect(row).toBeDefined()
    expect(row?.label).toBe('Sem campeonato')
  })

  it('missing marketType → "—" bucket with label "Sem mercado"', () => {
    const bets: Bet[] = [
      mkBet({
        ID: 'b1',
        stake: 10,
        result: 'LOSS',
        betType: 'SINGLE',
        placedAt: '2026-01-01T10:00:00Z',
        settledAt: '2026-01-01T12:00:00Z',
        selections: [
          { ID: 's1', pick: 'X', odds: 2, result: 'LOSS' },
        ],
      }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const row = stats.breakdowns.market.find(r => r.key === '—')
    expect(row).toBeDefined()
    expect(row?.label).toBe('Sem mercado')
  })

  it('championship uses match.competition fallback', () => {
    const bets: Bet[] = [
      mkBet({
        ID: 'b1',
        stake: 10,
        potentialReturn: 20,
        result: 'WIN',
        betType: 'SINGLE',
        placedAt: '2026-01-01T10:00:00Z',
        settledAt: '2026-01-01T12:00:00Z',
        selections: [
          {
            ID: 's1',
            pick: 'X',
            odds: 2,
            result: 'WIN',
            match: { ID: 'm1', competition: { ID: 'c3', name: 'Liga C', sport: '', country: '' } },
          },
        ],
      }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    const keys = stats.breakdowns.championship.map(r => r.key)
    expect(keys).toContain('c3')
  })
})

// ─── computeDashboardStats – recent ──────────────────────────────────────────

describe('computeDashboardStats – recent', () => {
  it('series = cumulative profit over settled bets, oldest→newest', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T10:00:00Z' }),
      mkBet({ ID: 'b2', stake: 5, result: 'LOSS', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T10:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.series).toEqual([
      { index: 0, cumulative: 10 },
      { index: 1, cumulative: 5 },
    ])
  })

  it('series excludes PENDING bets', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T10:00:00Z' }),
      mkBet({ ID: 'b2', stake: 5, result: 'PENDING', placedAt: '2026-01-02T10:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.series.length).toBe(1)
  })

  it('results = last 10 settled results, chronological (oldest→newest)', () => {
    const bets: Bet[] = Array.from({ length: 12 }, (_, i) =>
      mkBet({
        ID: `b${i}`,
        result: i % 2 === 0 ? 'WIN' : 'LOSS',
        placedAt: `2026-01-${String(i + 1).padStart(2, '0')}T10:00:00Z`,
        settledAt: `2026-01-${String(i + 1).padStart(2, '0')}T12:00:00Z`,
      }),
    )
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.results.length).toBe(10)
    // Last 10 settled, so skips the first 2 (i=0, i=1); starts from i=2
    expect(stats.recent.results[0]).toBe('WIN')   // i=2 is even → WIN
  })

  it('cold: 3 losses of last 4 settled → isCold true', () => {
    // 4 settled bets: LOSS, LOSS, LOSS, WIN
    const bets: Bet[] = [
      mkBet({ ID: 'b1', result: 'LOSS', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', result: 'LOSS', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
      mkBet({ ID: 'b3', result: 'LOSS', placedAt: '2026-01-03T10:00:00Z', settledAt: '2026-01-03T12:00:00Z' }),
      mkBet({ ID: 'b4', result: 'WIN', potentialReturn: 20, placedAt: '2026-01-04T10:00:00Z', settledAt: '2026-01-04T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.cold.losses).toBe(3)
    expect(stats.recent.cold.of).toBe(4)
    expect(stats.recent.cold.isCold).toBe(true)
  })

  it('cold: fewer than 4 settled → isCold false regardless of losses', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', result: 'LOSS', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', result: 'LOSS', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
      mkBet({ ID: 'b3', result: 'LOSS', placedAt: '2026-01-03T10:00:00Z', settledAt: '2026-01-03T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.cold.of).toBe(3)
    expect(stats.recent.cold.isCold).toBe(false)
  })

  it('cold: HALF_LOSS counts as a loss', () => {
    const bets: Bet[] = [
      mkBet({ ID: 'b1', result: 'HALF_LOSS', placedAt: '2026-01-01T10:00:00Z', settledAt: '2026-01-01T12:00:00Z' }),
      mkBet({ ID: 'b2', result: 'LOSS', placedAt: '2026-01-02T10:00:00Z', settledAt: '2026-01-02T12:00:00Z' }),
      mkBet({ ID: 'b3', result: 'LOSS', placedAt: '2026-01-03T10:00:00Z', settledAt: '2026-01-03T12:00:00Z' }),
      mkBet({ ID: 'b4', result: 'WIN', potentialReturn: 20, placedAt: '2026-01-04T10:00:00Z', settledAt: '2026-01-04T12:00:00Z' }),
    ]
    const stats = computeDashboardStats(bets, null, { dateFrom: null, dateTo: null })
    expect(stats.recent.cold.losses).toBe(3)
    expect(stats.recent.cold.isCold).toBe(true)
  })
})

// ─── empty input ─────────────────────────────────────────────────────────────

describe('computeDashboardStats – empty input', () => {
  it('returns all zeros, empty arrays, isCold false, no NaN', () => {
    const stats = computeDashboardStats([], null, { dateFrom: null, dateTo: null })
    expect(stats.kpis.betCount).toBe(0)
    expect(stats.kpis.profit).toBe(0)
    expect(stats.kpis.roi).toBe(0)
    expect(stats.kpis.progression).toBe(0)
    expect(isNaN(stats.kpis.roi)).toBe(false)
    expect(isNaN(stats.kpis.profit)).toBe(false)
    expect(isNaN(stats.kpis.progression)).toBe(false)
    expect(stats.recent.series).toEqual([])
    expect(stats.recent.results).toEqual([])
    expect(stats.recent.cold.losses).toBe(0)
    expect(stats.recent.cold.of).toBe(0)
    expect(stats.recent.cold.isCold).toBe(false)
    expect(stats.breakdowns.championship).toEqual([])
    expect(stats.breakdowns.tipster).toEqual([])
    expect(stats.breakdowns.market).toEqual([])
    expect(stats.breakdowns.betType).toEqual([])
    expect(stats.breakdowns.bookmaker).toEqual([])
  })
})

// ─── DashboardFilters ─────────────────────────────────────────────────────────

describe('computeDashboardStats with DashboardFilters', () => {
  it('dateFrom/dateTo filter — bet outside range excluded', () => {
    const bet = mkBet({ placedAt: '2026-01-01T00:00:00Z', settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([bet], null, { dateFrom: '2026-02-01', dateTo: null })
    expect(stats.kpis.betCount).toBe(0)
  })
  it('dateFrom/dateTo filter — bet inside range included', () => {
    const bet = mkBet({ placedAt: '2026-03-01T00:00:00Z', settledAt: '2026-03-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([bet], null, { dateFrom: '2026-01-01', dateTo: '2026-12-31' })
    expect(stats.kpis.betCount).toBe(1)
  })
  it('tipsterFilter — bet with different tipster excluded', () => {
    const bet = mkBet({ tipster: { ID: 'tid-1', name: 'A' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null, tipsterFilter: 'tid-2' })
    expect(stats.kpis.betCount).toBe(0)
  })
  it('bookmakerFilter — bet with different bookmaker excluded', () => {
    const bet = mkBet({ bookmaker: { ID: 'bkm-1', name: 'B365' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null, bookmakerFilter: 'bkm-2' })
    expect(stats.kpis.betCount).toBe(0)
  })
  it('bookmaker breakdown populated', () => {
    const bet = mkBet({ bookmaker: { ID: 'bkm-1', name: 'B365' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null })
    expect(stats.breakdowns.bookmaker).toHaveLength(1)
    expect(stats.breakdowns.bookmaker[0].label).toBe('B365')
  })
  it('all filters compound — only matching bet included', () => {
    const match = mkBet({ tipster: { ID: 't1', name: 'T' }, bookmaker: { ID: 'b1', name: 'B' }, placedAt: '2026-06-01T00:00:00Z', settledAt: '2026-06-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const noMatch = mkBet({ ID: 'b2', tipster: { ID: 't2', name: 'X' }, bookmaker: { ID: 'b1', name: 'B' }, placedAt: '2026-06-01T00:00:00Z', settledAt: '2026-06-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
    const stats = computeDashboardStats([match, noMatch], null, { dateFrom: '2026-01-01', dateTo: null, tipsterFilter: 't1', bookmakerFilter: 'b1' })
    expect(stats.kpis.betCount).toBe(1)
  })
})
