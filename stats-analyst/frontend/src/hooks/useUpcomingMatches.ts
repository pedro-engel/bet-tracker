import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { UpcomingMatch } from '../api/types'

// Fetch upcoming matches for a date (ISO string); defaults to today when omitted
export function useUpcomingMatches(date?: string) {
  return useQuery({
    queryKey: ['upcoming', date ?? 'today'],
    queryFn: () =>
      apiFetch<{ date: string; matches: UpcomingMatch[] }>(
        `/api/upcoming${date ? `?date=${date}` : ''}`
      ).then(r => r.matches),
    staleTime: 300_000,
  })
}
