import { useQuery } from '@tanstack/react-query'
import {
  fetchCompetitions,
  fetchTipsters,
  fetchBookmakers,
  fetchTeams,
  fetchBets,
  fetchMatches,
} from '../api/queries'
import type { Competition, Tipster, Bookmaker, Team } from '../api/types'

// Generic entity-with-count shape used by all management hooks
export interface EntityWithCount<T> {
  entity: T
  count: number
}

// Fetches all competitions and all bets; computes distinct bet count per competition client-side
export function useCompetitionsWithCounts(): { data: EntityWithCount<Competition>[]; isLoading: boolean } {
  const compsQuery = useQuery({ queryKey: ['competitions'], queryFn: fetchCompetitions })
  const betsQuery  = useQuery({ queryKey: ['bets-all'],     queryFn: () => fetchBets() })

  const competitions = compsQuery.data ?? []
  const bets         = betsQuery.data  ?? []

  // Count distinct bets referencing each competition via direct selection or match.competition
  const data: EntityWithCount<Competition>[] = competitions.map(comp => ({
    entity: comp,
    count: bets.filter(bet =>
      (bet.selections ?? []).some(
        sel =>
          sel.competition?.ID === comp.ID ||
          sel.match?.competition?.ID === comp.ID,
      ),
    ).length,
  }))

  return { data, isLoading: compsQuery.isLoading || betsQuery.isLoading }
}

// Fetches all tipsters and all bets; computes bet count per tipster client-side
export function useTipstersWithCounts(): { data: EntityWithCount<Tipster>[]; isLoading: boolean } {
  const tipstersQuery = useQuery({ queryKey: ['tipsters'], queryFn: fetchTipsters })
  const betsQuery     = useQuery({ queryKey: ['bets-all'], queryFn: () => fetchBets() })

  const tipsters = tipstersQuery.data ?? []
  const bets     = betsQuery.data     ?? []

  // Count bets associated with each tipster
  const data: EntityWithCount<Tipster>[] = tipsters.map(t => ({
    entity: t,
    count: bets.filter(b => b.tipster?.ID === t.ID).length,
  }))

  return { data, isLoading: tipstersQuery.isLoading || betsQuery.isLoading }
}

// Fetches all bookmakers and all bets; computes bet count per bookmaker client-side
export function useBookmakersWithCounts(): { data: EntityWithCount<Bookmaker>[]; isLoading: boolean } {
  const bookmakersQuery = useQuery({ queryKey: ['bookmakers'], queryFn: fetchBookmakers })
  const betsQuery       = useQuery({ queryKey: ['bets-all'],   queryFn: () => fetchBets() })

  const bookmakers = bookmakersQuery.data ?? []
  const bets       = betsQuery.data       ?? []

  // Count bets associated with each bookmaker
  const data: EntityWithCount<Bookmaker>[] = bookmakers.map(bkm => ({
    entity: bkm,
    count: bets.filter(b => b.bookmaker?.ID === bkm.ID).length,
  }))

  return { data, isLoading: bookmakersQuery.isLoading || betsQuery.isLoading }
}

// Fetches all teams and all matches; computes match count per team client-side
export function useTeamsWithMatchCounts(): { data: EntityWithCount<Team>[]; isLoading: boolean } {
  const teamsQuery   = useQuery({ queryKey: ['teams'],   queryFn: fetchTeams })
  const matchesQuery = useQuery({ queryKey: ['matches'], queryFn: fetchMatches })

  const teams   = teamsQuery.data   ?? []
  const matches = matchesQuery.data ?? []

  // Count matches where the team appears as home or away
  const data: EntityWithCount<Team>[] = teams.map(t => ({
    entity: t,
    count: matches.filter(m => m.homeTeam?.ID === t.ID || m.awayTeam?.ID === t.ID).length,
  }))

  return { data, isLoading: teamsQuery.isLoading || matchesQuery.isLoading }
}
