import { useQuery } from '@tanstack/react-query'
import { fetchBets } from '../api/queries'
import type { Bet, BetResult, BetType } from '../api/types'

export interface BetFilters {
  result?: BetResult | ''
  bookmakerName?: string
  betType?: BetType | ''
  // Entity ID filters — populated from URL params when navigating from management pages
  bookmaker_ID?: string
  tipster_ID?: string
  championship_ID?: string
}

// Fetches bets scoped to bankrollId and applies client-side filters
export function useBets(filters: BetFilters = {}, bankrollId?: string) {
  const query = useQuery({
    // Include entity ID filters in the key so TanStack Query re-fetches when they change
    queryKey: ['bets', bankrollId, filters.bookmaker_ID, filters.tipster_ID, filters.championship_ID],
    queryFn: () => fetchBets(bankrollId),
  })

  const filtered = (query.data ?? []).filter((bet: Bet) => {
    if (filters.result && bet.result !== filters.result) return false
    if (filters.bookmakerName && bet.bookmaker?.name !== filters.bookmakerName) return false
    if (filters.betType && bet.betType !== filters.betType) return false
    if (filters.bookmaker_ID && bet.bookmaker?.ID !== filters.bookmaker_ID) return false
    if (filters.tipster_ID && bet.tipster?.ID !== filters.tipster_ID) return false
    if (filters.championship_ID) {
      const sels = bet.selections ?? []
      const match = sels.some(s =>
        s.competition?.ID === filters.championship_ID ||
        s.match?.competition?.ID === filters.championship_ID
      )
      if (!match) return false
    }
    return true
  })

  return {
    bets: filtered,
    allBets: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
