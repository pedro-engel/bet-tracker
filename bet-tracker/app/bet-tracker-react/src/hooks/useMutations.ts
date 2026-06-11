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
  patchBookmaker,
  patchTipster,
  patchTeam,
  patchCompetition,
  postSport,
  postMarket,
  patchSport,
  patchMarket,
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bets'] }),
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

// Rename an existing bookmaker
export function usePatchBookmaker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => patchBookmaker(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookmakers'] }),
  })
}

// Rename an existing tipster
export function usePatchTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => patchTipster(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tipsters'] }),
  })
}

// Rename an existing team
export function usePatchTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => patchTeam(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  })
}

// Update name, sport, or country on an existing competition
export function usePatchCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; sport?: string; country?: string } }) => patchCompetition(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competitions'] }),
  })
}

export function usePostSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postSport,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sports'] }),
  })
}

export function usePostMarket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postMarket,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['markets'] }),
  })
}

export function usePatchSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => patchSport(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sports'] }),
  })
}

export function usePatchMarket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => patchMarket(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['markets'] }),
  })
}
