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
  patchCompetition,
  deleteCompetition,
  patchTipster,
  deleteTipster,
  patchBookmaker,
  deleteBookmaker,
  patchTeam,
  deleteTeam,
} from '../api/mutations'
import type { Competition, Tipster, Bookmaker, Team } from '../api/types'

// All write mutations with automatic cache invalidation on success
export function useCreateBet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createBet,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bets'] })
      qc.invalidateQueries({ queryKey: ['bets-all'] })
    },
  })
}

export function useUpdateBetResult() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: updateBetResult,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bets'] })
      qc.invalidateQueries({ queryKey: ['bets-all'] })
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

// ── Management entity mutations ───────────────────────────────────────────────

export function usePatchCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Competition> }) =>
      patchCompetition(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competitions'] }),
  })
}

export function useDeleteCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteCompetition,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['competitions'] })
      qc.invalidateQueries({ queryKey: ['bets-all'] })
    },
  })
}

export function usePatchTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Tipster> }) =>
      patchTipster(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tipsters'] }),
  })
}

export function useDeleteTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteTipster,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tipsters'] })
      qc.invalidateQueries({ queryKey: ['bets-all'] })
    },
  })
}

export function usePatchBookmaker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Bookmaker> }) =>
      patchBookmaker(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookmakers'] }),
  })
}

export function useDeleteBookmaker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteBookmaker,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookmakers'] })
      qc.invalidateQueries({ queryKey: ['bets-all'] })
    },
  })
}

export function usePatchTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Team> }) =>
      patchTeam(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function useDeleteTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteTeam,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teams'] })
      qc.invalidateQueries({ queryKey: ['matches'] })
    },
  })
}
