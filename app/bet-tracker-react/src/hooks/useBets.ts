import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchBetsPage, type ServerBetFilters } from '../api/queries'
import type { Bet, BetResult, BetType } from '../api/types'

export interface BetFilters {
  result?: BetResult | ''
  betType?: BetType | ''
  // Entity ID filters — populated from URL params when navigating from management pages
  bookmaker_ID?: string
  tipster_ID?: string
  championship_ID?: string
}

const PAGE_SIZE = 25

// Fetches a page of bets scoped to bankrollId with server-side filtering.
// Championship is filtered client-side within the page (it spans selections,
// which OData can't filter flatly here); all other filters are pushed server-side.
export function useBets(filters: BetFilters = {}, bankrollId?: string) {
  const [page, setPage] = useState(0)

  const serverFilters: ServerBetFilters = {
    bankrollId,
    result: filters.result || undefined,
    betType: filters.betType || undefined,
    bookmaker_ID: filters.bookmaker_ID || undefined,
    tipster_ID: filters.tipster_ID || undefined,
  }

  const query = useQuery({
    queryKey: [
      'bets',
      bankrollId,
      serverFilters.result ?? null,
      serverFilters.betType ?? null,
      serverFilters.bookmaker_ID ?? null,
      serverFilters.tipster_ID ?? null,
      page,
    ],
    queryFn: () => fetchBetsPage(serverFilters, { top: PAGE_SIZE, skip: page * PAGE_SIZE }),
    enabled: !!bankrollId,
    placeholderData: keepPreviousData,
  })

  const pageBets = query.data?.bets ?? []
  const total = query.data?.total ?? 0

  // Championship filter applies within the fetched page (selection-level)
  const bets = filters.championship_ID
    ? pageBets.filter((bet: Bet) => {
        const sels = bet.selections ?? []
        return sels.some(
          s =>
            s.competition?.ID === filters.championship_ID ||
            s.match?.competition?.ID === filters.championship_ID,
        )
      })
    : pageBets

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return {
    bets,
    total,
    page,
    pageCount,
    pageSize: PAGE_SIZE,
    setPage,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
