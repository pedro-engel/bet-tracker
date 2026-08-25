import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createBet,
  updateBetResult,
  patchBet,
  patchSelection,
  postSelection,
  deleteSelection,
  postBookmaker,
  postTipster,
  postTeam,
  postCompetition,
  postMatch,
  postBankroll,
  postSport,
  postMarketType,
} from '../api/mutations'

// All write mutations with automatic cache invalidation on success
export function useCreateBet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createBet,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bets'] }),
  })
}

export function useUpdateBetResult() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: updateBetResult,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bets'] })
      qc.invalidateQueries({ queryKey: ['bankrolls'] })
    },
  })
}

export function usePatchBet(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof patchBet>[1]) => patchBet(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bets'] })
      qc.invalidateQueries({ queryKey: ['bet', id] })
    },
  })
}

export function usePatchSelection() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof patchSelection>[1] }) =>
      patchSelection(id, data),
  })
}

export function usePostSelection() {
  return useMutation({ mutationFn: postSelection })
}

export function useDeleteSelection() {
  return useMutation({ mutationFn: deleteSelection })
}

export function usePostBookmaker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postBookmaker,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookmakers'] }),
  })
}

export function usePostTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postTipster,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tipsters'] }),
  })
}

export function usePostTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postTeam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function usePostCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postCompetition,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competitions'] }),
  })
}

export function usePostMatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postMatch,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['matches'] }),
  })
}

export function usePostBankroll() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postBankroll,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bankrolls'] }),
  })
}

export function usePostSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postSport,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sports'] }),
  })
}

export function usePostMarketType() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postMarketType,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['marketTypes'] }),
  })
}
