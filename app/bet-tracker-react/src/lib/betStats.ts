import type { Bet, Bankroll, BetResult } from '../api/types'

// Exported period type for filtering bets by placedAt date (used by PeriodToggle)
export type Period = 'ALL' | '30D' | '7D'

// Filters for computeDashboardStats — date range plus optional entity ID filters
export interface DashboardFilters {
  dateFrom: string | null  // ISO date string 'YYYY-MM-DD' or null
  dateTo:   string | null
  tipsterFilter?:      string  // entity ID
  bookmakerFilter?:    string  // entity ID
  championshipFilter?: string  // entity ID
}

// A single row in a breakdown dimension table
export interface DimRow {
  key: string
  label: string
  bets: number
  profit: number
  roi: number
}

// Full dashboard stats shape consumed by Tasks 3–4
export interface DashboardStats {
  kpis: { betCount: number; profit: number; roi: number; progression: number }
  recent: {
    series: { index: number; cumulative: number }[]
    results: BetResult[]
    cold: { losses: number; of: number; isCold: boolean }
  }
  breakdowns: {
    championship: DimRow[]
    tipster:      DimRow[]
    market:       DimRow[]
    betType:      DimRow[]
    bookmaker:    DimRow[]
  }
}

// Returns profit for a settled bet; null when PENDING or missing settledAt
export function betProfit(bet: Bet): number | null {
  if (bet.result === 'PENDING' || !bet.settledAt) return null
  switch (bet.result) {
    case 'WIN':       return bet.potentialReturn - bet.stake
    case 'LOSS':      return -bet.stake
    case 'HALF_WIN':  return (bet.potentialReturn - bet.stake) / 2
    case 'HALF_LOSS': return -bet.stake / 2
    case 'VOID':
    case 'CANCELLED': return 0
    default:          return null
  }
}

// Returns the cutoff ISO string for a given period relative to now (kept for PeriodToggle compat)
export function periodCutoff(period: Period): string | null {
  if (period === 'ALL') return null
  const days = period === '7D' ? 7 : 30
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return cutoff.toISOString()
}

// Returns true if the result counts as a cold-streak loss
function isLossResult(result: BetResult): boolean {
  return result === 'LOSS' || result === 'HALF_LOSS'
}

// Accumulates DimRow data into a Map keyed by dimension key
function accumulateDim(
  map: Map<string, { label: string; stake: number; profit: number; count: number }>,
  key: string,
  label: string,
  stake: number,
  profit: number,
): void {
  const existing = map.get(key)
  if (existing) {
    existing.profit += profit
    existing.stake  += stake
    existing.count  += 1
  } else {
    map.set(key, { label, stake, profit, count: 1 })
  }
}

// Converts an accumulator map to sorted DimRow[] (bleeders/lowest profit first)
function toSortedRows(
  map: Map<string, { label: string; stake: number; profit: number; count: number }>,
): DimRow[] {
  return Array.from(map.entries())
    .map(([key, { label, stake, profit, count }]) => ({
      key,
      label,
      bets: count,
      profit,
      roi: stake === 0 ? 0 : profit / stake,
    }))
    .sort((a, b) => a.profit - b.profit)
}

// Computes full dashboard statistics for the given bets, bankroll, and filters
export function computeDashboardStats(
  bets: Bet[],
  bankroll: Bankroll | null,
  filters: DashboardFilters,
): DashboardStats {
  const { dateFrom, dateTo, tipsterFilter, bookmakerFilter, championshipFilter } = filters

  // Filter by date range — compare placedAt date slice against dateFrom / dateTo
  let filteredBets = bets
  if (dateFrom !== null) {
    filteredBets = filteredBets.filter(b => b.placedAt.slice(0, 10) >= dateFrom)
  }
  if (dateTo !== null) {
    filteredBets = filteredBets.filter(b => b.placedAt.slice(0, 10) <= dateTo)
  }

  // Filter by tipster entity ID
  if (tipsterFilter !== undefined) {
    filteredBets = filteredBets.filter(b => b.tipster?.ID === tipsterFilter)
  }

  // Filter by bookmaker entity ID
  if (bookmakerFilter !== undefined) {
    filteredBets = filteredBets.filter(b => b.bookmaker?.ID === bookmakerFilter)
  }

  // Filter by championship — keep bet if any selection matches the championship ID
  if (championshipFilter !== undefined) {
    filteredBets = filteredBets.filter(b =>
      (b.selections ?? []).some(
        sel =>
          sel.competition?.ID === championshipFilter ||
          sel.match?.competition?.ID === championshipFilter,
      ),
    )
  }

  // Split into settled / unsettled
  const settled = filteredBets.filter(b => betProfit(b) !== null)

  // ── KPIs ──────────────────────────────────────────────────────────────────
  let totalProfit = 0
  let totalStake  = 0
  for (const bet of settled) {
    totalProfit += betProfit(bet) as number
    totalStake  += bet.stake
  }

  const roi         = totalStake === 0 ? 0 : totalProfit / totalStake
  const progression =
    bankroll?.initialCapital != null && bankroll?.currentCapital != null
      ? bankroll.currentCapital - bankroll.initialCapital
      : totalProfit

  // ── Breakdowns ────────────────────────────────────────────────────────────
  const champMap      = new Map<string, { label: string; stake: number; profit: number; count: number }>()
  const marketMap     = new Map<string, { label: string; stake: number; profit: number; count: number }>()
  const tipsterMap    = new Map<string, { label: string; stake: number; profit: number; count: number }>()
  const betTypeMap    = new Map<string, { label: string; stake: number; profit: number; count: number }>()
  const bookmakersMap = new Map<string, { label: string; stake: number; profit: number; count: number }>()

  for (const bet of settled) {
    const p = betProfit(bet) as number

    // Tipster — BET-level
    const tipsterKey   = bet.tipster?.ID   ?? '—'
    const tipsterLabel = bet.tipster?.name ?? '—'
    accumulateDim(tipsterMap, tipsterKey, tipsterLabel, bet.stake, p)

    // Bookmaker — BET-level
    const bookmakerKey   = bet.bookmaker?.ID   ?? '—'
    const bookmakerLabel = bet.bookmaker?.name ?? '—'
    accumulateDim(bookmakersMap, bookmakerKey, bookmakerLabel, bet.stake, p)

    // BetType — BET-level
    accumulateDim(betTypeMap, bet.betType, bet.betType, bet.stake, p)

    // Championship & Market — SELECTION-level (overcounting for multi-selection bets is expected)
    const selections = bet.selections ?? []
    if (selections.length === 0) {
      // No selections — fall into the "—" bucket for both dimensions
      accumulateDim(champMap,  '—', 'Sem campeonato', bet.stake, p)
      accumulateDim(marketMap, '—', 'Sem mercado',    bet.stake, p)
    } else {
      // Collect distinct championship and market keys for this bet to avoid same-bet duplicates per dim
      const champSeen  = new Set<string>()
      const marketSeen = new Set<string>()

      for (const sel of selections) {
        // Championship: direct competition → match.competition → '—'
        const compName   = sel.competition?.name ?? sel.match?.competition?.name
        const compKey    = sel.competition?.ID   ?? sel.match?.competition?.ID ?? '—'
        const champLabel = compName ?? 'Sem campeonato'

        if (!champSeen.has(compKey)) {
          champSeen.add(compKey)
          accumulateDim(champMap, compKey, champLabel, bet.stake, p)
        }

        // Market: marketType → '—'
        const mktName  = sel.marketType?.name
        const mktKey   = sel.marketType?.ID ?? '—'
        const mktLabel = mktName ?? 'Sem mercado'

        if (!marketSeen.has(mktKey)) {
          marketSeen.add(mktKey)
          accumulateDim(marketMap, mktKey, mktLabel, bet.stake, p)
        }
      }
    }
  }

  // ── Recent ────────────────────────────────────────────────────────────────
  // Sort settled bets by settledAt ascending (oldest first)
  const sortedSettled = [...settled].sort(
    (a, b) => (a.settledAt ?? '').localeCompare(b.settledAt ?? ''),
  )

  // Cumulative profit series
  let cumulative = 0
  const series = sortedSettled.map((bet, idx) => {
    cumulative += betProfit(bet) as number
    return { index: idx, cumulative }
  })

  // Last 10 results, chronological (oldest→newest within the last 10)
  const results: BetResult[] = sortedSettled.slice(-10).map(b => b.result)

  // Cold streak: count losses in last 4 settled
  const last4  = sortedSettled.slice(-4)
  const of_    = Math.min(4, settled.length)
  const losses = last4.filter(b => isLossResult(b.result)).length
  const isCold = losses >= 3 && of_ >= 4

  return {
    kpis: {
      betCount: settled.length,
      profit: totalProfit,
      roi,
      progression,
    },
    recent: {
      series,
      results,
      cold: { losses, of: of_, isCold },
    },
    breakdowns: {
      championship: toSortedRows(champMap),
      tipster:      toSortedRows(tipsterMap),
      market:       toSortedRows(marketMap),
      betType:      toSortedRows(betTypeMap),
      bookmaker:    toSortedRows(bookmakersMap),
    },
  }
}
