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

// Loads all reference lookup data in parallel, 5-minute cache
export function useReferenceData() {
  const bookmakers = useQuery({
    queryKey: ['bookmakers'],
    queryFn: fetchBookmakers,
    staleTime: STALE,
  })

  const tipsters = useQuery({
    queryKey: ['tipsters'],
    queryFn: fetchTipsters,
    staleTime: STALE,
  })

  const teams = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
    staleTime: STALE,
  })

  const competitions = useQuery({
    queryKey: ['competitions'],
    queryFn: fetchCompetitions,
    staleTime: STALE,
  })

  const matches = useQuery({
    queryKey: ['matches'],
    queryFn: fetchMatches,
    staleTime: STALE,
  })

  const sports = useQuery({
    queryKey: ['sports'],
    queryFn: fetchSports,
    staleTime: STALE,
  })

  const markets = useQuery({
    queryKey: ['markets'],
    queryFn: fetchMarkets,
    staleTime: STALE,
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

// Hook to get queryClient for manual invalidations
export function useRefDataInvalidator() {
  const queryClient = useQueryClient()
  return {
    invalidateBookmakers: () => queryClient.invalidateQueries({ queryKey: ['bookmakers'] }),
    invalidateTipsters: () => queryClient.invalidateQueries({ queryKey: ['tipsters'] }),
    invalidateTeams: () => queryClient.invalidateQueries({ queryKey: ['teams'] }),
    invalidateCompetitions: () => queryClient.invalidateQueries({ queryKey: ['competitions'] }),
    invalidateMatches: () => queryClient.invalidateQueries({ queryKey: ['matches'] }),
  }
}
