// Mirror of backend models/responses.py dataclasses — snake_case preserved

export interface StatPair { team: number; opponent: number }

export interface MatchStats {
  corners: StatPair; yellow_cards: StatPair; red_cards: StatPair
  possession: StatPair; shots: StatPair; shots_on_target: StatPair
  fouls: StatPair; offsides: StatPair
}

export interface MatchTeam { id: number; name: string; score: number | null }

export interface MatchEntry {
  id: number; date: number; tournament: string
  home: MatchTeam; away: MatchTeam; stats: MatchStats
}

export interface EntityInfo { id: number; name: string; logo: string }

export interface EntitySummary {
  matches_played: number
  avg_corners: number; avg_yellow_cards: number; avg_red_cards: number
  avg_possession: number; avg_shots: number; avg_shots_on_target: number
  avg_fouls: number; avg_offsides: number
}

export interface EntityStatsResponse {
  entity: EntityInfo; summary: EntitySummary; matches: MatchEntry[]
}

export interface SearchResult {
  id: number; name: string; country: string; type: 'team' | 'nation'; logo: string
}

export interface LiveMatch {
  id: number; tournament: string; minute: number; home: MatchTeam; away: MatchTeam
}

export interface UpcomingMatch {
  id: number; tournament: string; kickoff: number; home: MatchTeam; away: MatchTeam
}

export type RecencyFilter = 'all' | 'last10' | 'last5'
export type VenueFilter = 'all' | 'home' | 'away'
