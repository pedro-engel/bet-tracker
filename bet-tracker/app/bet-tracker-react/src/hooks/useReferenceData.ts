import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchBookmakers,
  fetchTipsters,
  fetchTeams,
  fetchCompetitions,
  fetchMatches,
  fetchSports,
  fetchMarkets,
} from '../api/queries'

const STALE = 5 * 60 * 1000

// Loads all reference data scoped to the active bankroll
export function useReferenceData(bankrollId?: string) {
  const enabled = !!bankrollId

  const bookmakers = useQuery({
    queryKey: ['bookmakers', bankrollId],
    queryFn: () => fetchBookmakers(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const tipsters = useQuery({
    queryKey: ['tipsters', bankrollId],
    queryFn: () => fetchTipsters(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const teams = useQuery({
    queryKey: ['teams', bankrollId],
    queryFn: () => fetchTeams(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const competitions = useQuery({
    queryKey: ['competitions', bankrollId],
    queryFn: () => fetchCompetitions(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const matches = useQuery({
    queryKey: ['matches', bankrollId],
    queryFn: () => fetchMatches(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const sports = useQuery({
    queryKey: ['sports', bankrollId],
    queryFn: () => fetchSports(bankrollId),
    staleTime: STALE,
    enabled,
  })

  const markets = useQuery({
    queryKey: ['markets', bankrollId],
    queryFn: () => fetchMarkets(bankrollId),
    staleTime: STALE,
    enabled,
  })

  return {
    bookmakers: bookmakers.data ?? [],
    tipsters: tipsters.data ?? [],
    teams: teams.data ?? [],
    competitions: competitions.data ?? [],
    matches: matches.data ?? [],
    sports: sports.data ?? [],
    markets: markets.data ?? [],
    isLoading:
      bookmakers.isLoading ||
      tipsters.isLoading ||
      teams.isLoading ||
      competitions.isLoading ||
      matches.isLoading ||
      sports.isLoading ||
      markets.isLoading,
  }
}

// Hook to get queryClient for manual invalidations (pass bankrollId to scope correctly)
export function useRefDataInvalidator(bankrollId?: string) {
  const queryClient = useQueryClient()
  return {
    invalidateBookmakers: () => queryClient.invalidateQueries({ queryKey: ['bookmakers', bankrollId] }),
    invalidateTipsters: () => queryClient.invalidateQueries({ queryKey: ['tipsters', bankrollId] }),
    invalidateTeams: () => queryClient.invalidateQueries({ queryKey: ['teams', bankrollId] }),
    invalidateCompetitions: () => queryClient.invalidateQueries({ queryKey: ['competitions', bankrollId] }),
    invalidateMatches: () => queryClient.invalidateQueries({ queryKey: ['matches', bankrollId] }),
  }
}
