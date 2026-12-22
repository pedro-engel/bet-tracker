import { apiFetch } from './client'
import { entityKey } from './odata'
import type {
  Bet,
  Selection,
  Bankroll,
  Bookmaker,
  Tipster,
  Team,
  Competition,
  Match,
  CreateBetPayload,
  UpdateBetResultPayload,
  Sport,
  MarketType,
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
  await apiFetch(entityKey('Bets', id), {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// PATCH an existing selection
export async function patchSelection(
  id: string,
  data: Partial<Selection>
): Promise<void> {
  await apiFetch(entityKey('Selections', id), {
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
  await apiFetch(entityKey('Selections', id), { method: 'DELETE' })
}

// Create a new bookmaker inline
export async function postBookmaker(name: string): Promise<Bookmaker> {
  const res = await apiFetch<Bookmaker>('/Bookmakers', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
  if (!res) throw new Error('postBookmaker returned no data')
  return res
}

// Create a new tipster inline
export async function postTipster(name: string): Promise<Tipster> {
  const res = await apiFetch<Tipster>('/Tipsters', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
  if (!res) throw new Error('postTipster returned no data')
  return res
}

// Create a new team inline
export async function postTeam(name: string): Promise<Team> {
  const res = await apiFetch<Team>('/Teams', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
  if (!res) throw new Error('postTeam returned no data')
  return res
}

// Create a new competition inline
export async function postCompetition(data: {
  name: string
  sport: string
  country: string
}): Promise<Competition> {
  const res = await apiFetch<Competition>('/Competitions', {
    method: 'POST',
    body: JSON.stringify(data),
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
}): Promise<Match> {
  const res = await apiFetch<Match>('/Matches', {
    method: 'POST',
    body: JSON.stringify(data),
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

// Create a new sport inline
export async function postSport(name: string): Promise<Sport> {
  const res = await apiFetch<Sport>('/Sports', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
  if (!res) throw new Error('postSport returned no data')
  return res
}

// Create a new market type inline
export async function postMarketType(name: string): Promise<MarketType> {
  const res = await apiFetch<MarketType>('/MarketTypes', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
  if (!res) throw new Error('postMarketType returned no data')
  return res
}

// PATCH an existing competition
export async function patchCompetition(id: string, data: Partial<Competition>): Promise<void> {
  await apiFetch(entityKey('Competitions', id), { method: 'PATCH', body: JSON.stringify(data) })
}

// DELETE a competition by ID
export async function deleteCompetition(id: string): Promise<void> {
  await apiFetch(entityKey('Competitions', id), { method: 'DELETE' })
}

// PATCH an existing tipster
export async function patchTipster(id: string, data: Partial<Tipster>): Promise<void> {
  await apiFetch(entityKey('Tipsters', id), { method: 'PATCH', body: JSON.stringify(data) })
}

// DELETE a tipster by ID
export async function deleteTipster(id: string): Promise<void> {
  await apiFetch(entityKey('Tipsters', id), { method: 'DELETE' })
}

// PATCH an existing bookmaker
export async function patchBookmaker(id: string, data: Partial<Bookmaker>): Promise<void> {
  await apiFetch(entityKey('Bookmakers', id), { method: 'PATCH', body: JSON.stringify(data) })
}

// DELETE a bookmaker by ID
export async function deleteBookmaker(id: string): Promise<void> {
  await apiFetch(entityKey('Bookmakers', id), { method: 'DELETE' })
}

// PATCH an existing team
export async function patchTeam(id: string, data: Partial<Team>): Promise<void> {
  await apiFetch(entityKey('Teams', id), { method: 'PATCH', body: JSON.stringify(data) })
}

// DELETE a team by ID
export async function deleteTeam(id: string): Promise<void> {
  await apiFetch(entityKey('Teams', id), { method: 'DELETE' })
}