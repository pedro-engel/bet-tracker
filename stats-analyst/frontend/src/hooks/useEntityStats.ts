import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { EntityStatsResponse } from '../api/types'

// Fetch full stats for a team or nation entity; disabled until a valid id is provided
export function useEntityStats(entityId: number | null) {
  return useQuery({
    queryKey: ['entity-stats', entityId],
    queryFn: () =>
      apiFetch<EntityStatsResponse>(`/api/entity/${entityId}/stats?limit=20`),
    enabled: entityId !== null && entityId > 0,
    staleTime: 300_000,
  })
}
