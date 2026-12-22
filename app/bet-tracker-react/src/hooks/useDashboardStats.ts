import { useQuery } from '@tanstack/react-query'
import { fetchDashboardStats, type ServerDashboardFilters, type ServerDashboardStats } from '../api/queries'

// Fetches server-computed dashboard statistics for a bankroll + filters.
// Replaces the former client-side computeDashboardStats over all bets.
export function useDashboardStats(bankrollId: string | undefined, filters: ServerDashboardFilters) {
  const query = useQuery<ServerDashboardStats>({
    queryKey: [
      'dashboard-stats',
      bankrollId,
      filters.dateFrom ?? null,
      filters.dateTo ?? null,
      filters.tipsterFilter ?? null,
      filters.bookmakerFilter ?? null,
      filters.championshipFilter ?? null,
    ],
    queryFn: () => fetchDashboardStats(bankrollId!, filters),
    enabled: !!bankrollId,
  })

  return {
    stats: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
  }
}
