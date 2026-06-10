import { useQuery } from '@tanstack/react-query'
import { fetchBets } from '../api/queries'
import type { Bet, BetResult, BetType } from '../api/types'

export interface BetFilters {
  result?: BetResult | ''
  bookmakerName?: string
  betType?: BetType | ''
}

// Fetches bets scoped to bankrollId and applies client-side filters
export function useBets(filters: BetFilters = {}, bankrollId?: string) {
  const query = useQuery({
    queryKey: ['bets', bankrollId],
    queryFn: () => fetchBets(bankrollId),
  })

  const filtered = (query.data ?? []).filter((bet: Bet) => {
    if (filters.result && bet.result !== filters.result) return false
    if (filters.bookmakerName && bet.bookmaker?.name !== filters.bookmakerName) return false
    if (filters.betType && bet.betType !== filters.betType) return false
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
