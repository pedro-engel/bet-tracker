import { useQuery } from '@tanstack/react-query'
import { fetchBet } from '../api/queries'

// Fetch a single bet by ID with full nested expansion — only enabled when id is truthy
export function useBet(id: string | undefined) {
  return useQuery({
    queryKey: ['bet', id],
    queryFn: () => fetchBet(id!),
    enabled: !!id,
  })
}
