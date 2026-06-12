import { apiFetch } from './client'
import type {
  Bet,
  Selection,
  Bankroll,
  Bookmaker,
  Tipster,
  Team,
  Competition,
  Match,
  Sport,
  Market,
  CreateBetPayload,
  UpdateBetResultPayload,
} from './types'

// Create a new bet with selections via the CAP action
export async function createBet(payload: CreateBetPayload): Promise<Bet> {
  const res = await apiFetch<Bet>('/createBet', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (!res) throw new Error('createBet returned no data')
  return res
}

// Settle bet results via the CAP action
export async function updateBetResult(payload: UpdateBetResultPayload): Promise<Bet> {
  const res = await apiFetch<Bet>('/updateBetResult', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (!res) throw new Error('updateBetResult returned no data')
  return res
}

// PATCH existing bet header fields
export async function patchBet(id: string, data: Partial<Bet>): Promise<void> {
  await apiFetch(`/Bets('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// PATCH an existing selection
export async function patchSelection(
  id: string,
  data: Partial<Selection>
): Promise<void> {
  await apiFetch(`/Selections('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// POST a new selection linked to a bet
export async function postSelection(
  data: Omit<Selection, 'ID' | 'result'> & { bet_ID: string }
): Promise<Selection> {
  const res = await apiFetch<Selection>('/Selections', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('postSelection returned no data')
  return res
}

// DELETE a selection by ID
export async function deleteSelection(id: string): Promise<void> {
  await apiFetch(`/Selections('${id}')`, { method: 'DELETE' })
}

// Create a new bookmaker inline
export async function postBookmaker(name: string, bankrollId: string): Promise<Bookmaker> {
  const res = await apiFetch<Bookmaker>('/Bookmakers', {
    method: 'POST',
    body: JSON.stringify({ name, bankroll_ID: bankrollId }),
  })
  if (!res) throw new Error('postBookmaker returned no data')
  return res
}

// Create a new tipster inline
export async function postTipster(name: string, bankrollId: string): Promise<Tipster> {
  const res = await apiFetch<Tipster>('/Tipsters', {
    method: 'POST',
    body: JSON.stringify({ name, bankroll_ID: bankrollId }),
  })
  if (!res) throw new Error('postTipster returned no data')
  return res
}

// Create a new team inline
export async function postTeam(name: string, bankrollId: string): Promise<Team> {
  const res = await apiFetch<Team>('/Teams', {
    method: 'POST',
    body: JSON.stringify({ name, bankroll_ID: bankrollId }),
  })
  if (!res) throw new Error('postTeam returned no data')
  return res
}

// Create a new competition inline
export async function postCompetition(data: {
  name: string
  sport: string
  country: string
  bankrollId: string
}): Promise<Competition> {
  const res = await apiFetch<Competition>('/Competitions', {
    method: 'POST',
    body: JSON.stringify({ name: data.name, sport: data.sport, country: data.country, bankroll_ID: data.bankrollId }),
  })
  if (!res) throw new Error('postCompetition returned no data')
  return res
}

// Create a new match inline
export async function postMatch(data: {
  homeTeam_ID: string
  awayTeam_ID: string
  competition_ID: string
  startTime: string
  bankrollId: string
}): Promise<Match> {
  const res = await apiFetch<Match>('/Matches', {
    method: 'POST',
    body: JSON.stringify({
      homeTeam_ID: data.homeTeam_ID,
      awayTeam_ID: data.awayTeam_ID,
      competition_ID: data.competition_ID,
      startTime: data.startTime,
      bankroll_ID: data.bankrollId,
    }),
  })
  if (!res) throw new Error('postMatch returned no data')
  return res
}

// Create a new bankroll for the given user
export async function postBankroll(data: {
  name: string
  currency: string
  user_ID: string
  initialCapital: number
}): Promise<Bankroll> {
  const res = await apiFetch<Bankroll>('/Bankrolls', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('postBankroll returned no data')
  return res
}

// Update a bookmaker's name
export async function patchBookmaker(id: string, name: string): Promise<void> {
  await apiFetch(`/Bookmakers('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

// Update a tipster's name
export async function patchTipster(id: string, name: string): Promise<void> {
  await apiFetch(`/Tipsters('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

// Update a team's name
export async function patchTeam(id: string, name: string): Promise<void> {
  await apiFetch(`/Teams('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

// Update a competition's name, sport, and country
export async function patchCompetition(id: string, data: { name?: string; sport?: string; country?: string }): Promise<void> {
  await apiFetch(`/Competitions('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// Create a new sport
export async function postSport(name: string, bankrollId: string): Promise<Sport> {
  const res = await apiFetch<Sport>('/Sports', {
    method: 'POST',
    body: JSON.stringify({ name, bankroll_ID: bankrollId }),
  })
  if (!res) throw new Error('postSport returned no data')
  return res
}

// Create a new market
export async function postMarket(name: string, bankrollId: string): Promise<Market> {
  const res = await apiFetch<Market>('/Markets', {
    method: 'POST',
    body: JSON.stringify({ name, bankroll_ID: bankrollId }),
  })
  if (!res) throw new Error('postMarket returned no data')
  return res
}

// Update a sport's name
export async function patchSport(id: string, name: string): Promise<void> {
  await apiFetch(`/Sports('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

// Update a market's name
export async function patchMarket(id: string, name: string): Promise<void> {
  await apiFetch(`/Markets('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

// Update bankroll settings
export async function patchBankroll(id: string, data: { name?: string; currency?: string; initialCapital?: number }): Promise<void> {
  await apiFetch(`/Bankrolls('${id}')`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// Delete a team by ID
export async function deleteTeam(id: string): Promise<void> {
  await apiFetch(`/Teams('${id}')`, { method: 'DELETE' })
}

// Delete a match by ID
export async function deleteMatch(id: string): Promise<void> {
  await apiFetch(`/Matches('${id}')`, { method: 'DELETE' })
}

// Delete a bookmaker by ID
export async function deleteBookmaker(id: string): Promise<void> {
  await apiFetch(`/Bookmakers('${id}')`, { method: 'DELETE' })
}

// Delete a tipster by ID
export async function deleteTipster(id: string): Promise<void> {
  await apiFetch(`/Tipsters('${id}')`, { method: 'DELETE' })
}

// Delete a competition by ID
export async function deleteCompetition(id: string): Promise<void> {
  await apiFetch(`/Competitions('${id}')`, { method: 'DELETE' })
}

// Delete a sport by ID
export async function deleteSport(id: string): Promise<void> {
  await apiFetch(`/Sports('${id}')`, { method: 'DELETE' })
}

// Delete a market by ID
export async function deleteMarket(id: string): Promise<void> {
  await apiFetch(`/Markets('${id}')`, { method: 'DELETE' })
}

// Delete a bet and all its selections by ID
export async function deleteBet(id: string): Promise<void> {
  await apiFetch(`/Bets('${id}')`, { method: 'DELETE' })
}
