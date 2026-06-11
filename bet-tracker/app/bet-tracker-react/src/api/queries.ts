import { apiFetch } from './client'
import type { User, Bankroll, Bookmaker, Tipster, Team, Competition, Match, Bet, Sport, Market } from './types'

interface ODataList<T> {
  value: T[]
}

// Fetch the hardcoded "Pedro Engel" user
export async function fetchUser(): Promise<User> {
  const res = await apiFetch<ODataList<User>>(
    `/Users?$filter=name eq 'Pedro Engel'&$top=1`
  )
  const user = res?.value?.[0]
  if (!user) throw new Error('User "Pedro Engel" not found')
  return user
}

// Fetch bankrolls for a given user ID
export async function fetchBankrolls(userId: string): Promise<Bankroll[]> {
  const res = await apiFetch<ODataList<Bankroll>>(
    `/Bankrolls?$filter=user_ID eq '${userId}'`
  )
  return res?.value ?? []
}

export async function fetchBookmakers(bankrollId?: string): Promise<Bookmaker[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Bookmaker>>(`/Bookmakers${filter}`)
  return res?.value ?? []
}

export async function fetchTipsters(bankrollId?: string): Promise<Tipster[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Tipster>>(`/Tipsters${filter}`)
  return res?.value ?? []
}

export async function fetchTeams(bankrollId?: string): Promise<Team[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Team>>(`/Teams${filter}`)
  return res?.value ?? []
}

export async function fetchCompetitions(bankrollId?: string): Promise<Competition[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Competition>>(`/Competitions${filter}`)
  return res?.value ?? []
}

export async function fetchMatches(bankrollId?: string): Promise<Match[]> {
  const filter = bankrollId ? `&$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Match>>(
    `/Matches?$expand=homeTeam,awayTeam,competition${filter}`
  )
  return res?.value ?? []
}

// Fetch all sports
export async function fetchSports(bankrollId?: string): Promise<Sport[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Sport>>(`/Sports${filter}`)
  return res?.value ?? []
}

// Fetch all markets
export async function fetchMarkets(bankrollId?: string): Promise<Market[]> {
  const filter = bankrollId ? `?$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Market>>(`/Markets${filter}`)
  return res?.value ?? []
}

// Fetch bets, optionally scoped to a specific bankroll
export async function fetchBets(bankrollId?: string): Promise<Bet[]> {
  const filter = bankrollId ? `&$filter=bankroll_ID eq '${bankrollId}'` : ''
  const res = await apiFetch<ODataList<Bet>>(
    `/Bets?$expand=selections($expand=sport,market),bookmaker,tipster&$orderby=placedAt desc${filter}`
  )
  return res?.value ?? []
}

// Fetch a single bet with full nested expansion
export async function fetchBet(id: string): Promise<Bet> {
  const res = await apiFetch<Bet>(
    `/Bets('${id}')?$expand=selections($expand=match($expand=homeTeam,awayTeam,competition),competition,sport,market),bookmaker,tipster,bankroll`
  )
  if (!res) throw new Error(`Bet ${id} not found`)
  return res
}
