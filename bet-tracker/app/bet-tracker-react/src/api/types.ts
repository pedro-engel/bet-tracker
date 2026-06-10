export type BetType = 'SINGLE' | 'MULTIPLE' | 'SYSTEM'
export type BetDirection = 'BACK' | 'LAY'
export type BetResult = 'PENDING' | 'WIN' | 'LOSS' | 'VOID' | 'HALF_WIN' | 'HALF_LOSS' | 'CANCELLED'

export interface User {
  ID: string
  name: string
  email: string
}

export interface Bankroll {
  ID: string
  name: string
  currency: string
  user_ID?: string
}

export interface Bookmaker {
  ID: string
  name: string
}

export interface Tipster {
  ID: string
  name: string
}

export interface Team {
  ID: string
  name: string
}

export interface Competition {
  ID: string
  name: string
  sport: string
  country: string
}

export interface Match {
  ID: string
  homeTeam?: Team
  homeTeam_ID?: string
  awayTeam?: Team
  awayTeam_ID?: string
  competition?: Competition
  competition_ID?: string
  startTime?: string
}

export interface Selection {
  ID: string
  bet_ID?: string
  match_ID?: string
  competition_ID?: string
  description?: string
  sport: string
  marketType: string
  pick: string
  odds: number
  result: BetResult
  match?: Match
  competition?: Competition
}

export interface Bet {
  ID: string
  betType: BetType
  betDirection: BetDirection
  stake: number
  totalOdds: number
  potentialReturn: number
  result: BetResult
  placedAt: string
  settledAt?: string
  notes?: string
  bookmaker?: Bookmaker
  bookmaker_ID?: string
  tipster?: Tipster
  tipster_ID?: string
  bankroll?: Bankroll
  bankroll_ID?: string
  user_ID?: string
  selections?: Selection[]
}

export interface CreateBetPayload {
  userID: string
  bankrollID: string
  tipsterID?: string
  bookmakerID: string
  betType: BetType
  betDirection: BetDirection
  stake: number
  placedAt: string
  notes?: string
  selections: Array<{
    matchID?: string
    competitionID?: string
    description?: string
    sport: string
    marketType: string
    pick: string
    odds: number
  }>
}

export interface UpdateBetResultPayload {
  betId: string
  selections: Array<{
    id: string
    result: BetResult
  }>
}
