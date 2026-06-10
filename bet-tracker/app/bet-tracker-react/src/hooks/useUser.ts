import { useQuery } from '@tanstack/react-query'
import { fetchUser, fetchBankrolls } from '../api/queries'
import type { Bankroll } from '../api/types'

// Fetches the hardcoded "Pedro Engel" user and their bankrolls — never changes, stale forever
export function useUser() {
  const userQuery = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    staleTime: Infinity,
  })

  const bankrollsQuery = useQuery({
    queryKey: ['bankrolls', userQuery.data?.ID],
    queryFn: () => fetchBankrolls(userQuery.data!.ID),
    enabled: !!userQuery.data?.ID,
    staleTime: Infinity,
  })

  return {
    userId: userQuery.data?.ID ?? null,
    user: userQuery.data ?? null,
    bankrolls: (bankrollsQuery.data ?? []) as Bankroll[],
    isLoading: userQuery.isLoading || (!!userQuery.data && bankrollsQuery.isLoading),
    isError: userQuery.isError || bankrollsQuery.isError,
  }
}
