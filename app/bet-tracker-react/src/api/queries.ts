import { apiFetch } from './client'
import { assertUuid, odataString, entityKey, queryString } from './odata'
import type { User, Bankroll, Bookmaker, Tipster, Team, Competition, Match, Bet, Sport, MarketType } from './types'

interface ODataList<T> {
  value: T[]
}

// Fetch the hardcoded "Pedro Engel" user
export async function fetchUser(): Promise<User> {
  const res = await apiFetch<ODataList<User>>(
    `/Users${queryString({ $filter: `name eq ${odataString('Pedro Engel')}`, $top: 1 })}`
  )
  const user = res?.value?.[0]
  if (!user) throw new Error('User "Pedro Engel" not found')
  return user
}

// Fetch bankrolls for a given user ID
export async function fetchBankrolls(userId: string): Promise<Bankroll[]> {
  const res = await apiFetch<ODataList<Bankroll>>(
    `/Bankrolls${queryString({ $filter: `user_ID eq ${odataString(assertUuid(userId))}` })}`
  )
  return res?.value ?? []
}

export async function fetchBookmakers(): Promise<Bookmaker[]> {
  const res = await apiFetch<ODataList<Bookmaker>>('/Bookmakers')
  return res?.value ?? []
}

export async function fetchTipsters(): Promise<Tipster[]> {
  const res = await apiFetch<ODataList<Tipster>>('/Tipsters')
  return res?.value ?? []
}

export async function fetchTeams(): Promise<Team[]> {
  const res = await apiFetch<ODataList<Team>>('/Teams')
  return res?.value ?? []
}

export async function fetchCompetitions(): Promise<Competition[]> {
  const res = await apiFetch<ODataList<Competition>>('/Competitions')
  return res?.value ?? []
}

export async function fetchMatches(): Promise<Match[]> {
  const res = await apiFetch<ODataList<Match>>(
    '/Matches?$expand=homeTeam,awayTeam,competition'
  )
  return res?.value ?? []
}

export async function fetchSports(): Promise<Sport[]> {
  const res = await apiFetch<ODataList<Sport>>('/Sports')
  return res?.value ?? []
}

export async function fetchMarketTypes(): Promise<MarketType[]> {
  const res = await apiFetch<ODataList<MarketType>>('/MarketTypes')
  return res?.value ?? []
}

// Fetch bets, optionally scoped to a specific bankroll
export async function fetchBets(bankrollId?: string): Promise<Bet[]> {
  const expand =
    'selections($expand=sport,marketType,competition,match($expand=homeTeam,awayTeam,competition)),bookmaker,tipster'
  const res = await apiFetch<ODataList<Bet>>(
    `/Bets${queryString({
      $expand: expand,
      $orderby: 'placedAt desc',
      $filter: bankrollId ? `bankroll_ID eq ${odataString(assertUuid(bankrollId))}` : undefined,
    })}`
  )
  return res?.value ?? []
}

// Server-side filters pushed into $filter. All values are escaped/validated.
export interface ServerBetFilters {
  bankrollId?: string
  result?: string
  betType?: string
  bookmaker_ID?: string
  tipster_ID?: string
}

export interface BetPage {
  bets: Bet[]
  total: number
}

// Builds an OData $filter string from server-side filters (undefined if none)
function buildBetFilter(f: ServerBetFilters): string | undefined {
  const clauses: string[] = []
  if (f.bankrollId) clauses.push(`bankroll_ID eq ${odataString(assertUuid(f.bankrollId))}`)
  if (f.result) clauses.push(`result eq ${odataString(f.result)}`)
  if (f.betType) clauses.push(`betType eq ${odataString(f.betType)}`)
  if (f.bookmaker_ID) clauses.push(`bookmaker_ID eq ${odataString(assertUuid(f.bookmaker_ID))}`)
  if (f.tipster_ID) clauses.push(`tipster_ID eq ${odataString(assertUuid(f.tipster_ID))}`)
  return clauses.length ? clauses.join(' and ') : undefined
}

// Fetches one page of bets with server-side filtering, ordering and total count
export async function fetchBetsPage(
  filters: ServerBetFilters,
  page: { top: number; skip: number }
): Promise<BetPage> {
  const expand =
    'selections($expand=sport,marketType,competition,match($expand=homeTeam,awayTeam,competition)),bookmaker,tipster'
  const res = await apiFetch<ODataList<Bet> & { '@odata.count'?: number }>(
    `/Bets${queryString({
      $expand: expand,
      $orderby: 'placedAt desc,ID',
      $filter: buildBetFilter(filters),
      $top: page.top,
      $skip: page.skip,
      $count: 'true',
    })}`
  )
  return { bets: res?.value ?? [], total: res?.['@odata.count'] ?? 0 }
}

// Fetch a single bet with full nested expansion
export async function fetchBet(id: string): Promise<Bet> {
  const expand =
    'selections($expand=match($expand=homeTeam,awayTeam,competition),competition,sport,marketType),bookmaker,tipster,bankroll'
  const res = await apiFetch<Bet>(
    `${entityKey('Bets', id)}${queryString({ $expand: expand })}`
  )
  if (!res) throw new Error(`Bet ${id} not found`)
  return res
}
