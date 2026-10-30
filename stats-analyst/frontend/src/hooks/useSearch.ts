import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { SearchResult } from '../api/types'

// Fetch search results for teams/nations; disabled until at least 2 non-whitespace chars
export function useSearch(query: string) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () =>
      apiFetch<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(query)}`)
        .then(r => r.results),
    enabled: query.trim().length >= 2,
    staleTime: 60_000,
  })
}
