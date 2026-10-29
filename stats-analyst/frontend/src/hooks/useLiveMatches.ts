import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { LiveMatch } from '../api/types'

// Poll for currently live matches every minute
export function useLiveMatches() {
  return useQuery({
    queryKey: ['live'],
    queryFn: () =>
      apiFetch<{ matches: LiveMatch[] }>('/api/live').then(r => r.matches),
    staleTime: 60_000,
    refetchInterval: 60_000,
  })
}
