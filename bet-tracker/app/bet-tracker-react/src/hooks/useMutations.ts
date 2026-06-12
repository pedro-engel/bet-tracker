import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createBet,
  updateBetResult,
  patchBet,
  patchSelection,
  postSelection,
  deleteSelection,
  deleteBet,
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
  patchBankroll,
  deleteTeam,
  deleteMatch,
  deleteBookmaker,
  deleteTipster,
  deleteCompetition,
  deleteSport,
  deleteMarket,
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
    mutationFn: ({ name, bankrollId }: { name: string; bankrollId: string }) => postBookmaker(name, bankrollId),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['bookmakers', vars.bankrollId] }),
  })
}

export function usePostTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ name, bankrollId }: { name: string; bankrollId: string }) => postTipster(name, bankrollId),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['tipsters', vars.bankrollId] }),
  })
}

export function usePostTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ name, bankrollId }: { name: string; bankrollId: string }) => postTeam(name, bankrollId),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['teams', vars.bankrollId] }),
  })
}

export function usePostCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; sport: string; country: string; bankrollId: string }) => postCompetition(data),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['competitions', vars.bankrollId] }),
  })
}

export function usePostMatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { homeTeam_ID: string; awayTeam_ID: string; competition_ID: string; startTime: string; bankrollId: string }) => postMatch(data),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['matches', vars.bankrollId] }),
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
    mutationFn: ({ id, name }: { id: string; name: string; bankrollId?: string }) => patchBookmaker(id, name),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['bookmakers', vars.bankrollId] }),
  })
}

// Rename an existing tipster
export function usePatchTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string; bankrollId?: string }) => patchTipster(id, name),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['tipsters', vars.bankrollId] }),
  })
}

// Rename an existing team
export function usePatchTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string; bankrollId?: string }) => patchTeam(id, name),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['teams', vars.bankrollId] }),
  })
}

// Update name, sport, or country on an existing competition
export function usePatchCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; sport?: string; country?: string }; bankrollId?: string }) => patchCompetition(id, data),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['competitions', vars.bankrollId] }),
  })
}

export function usePostSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ name, bankrollId }: { name: string; bankrollId: string }) => postSport(name, bankrollId),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['sports', vars.bankrollId] }),
  })
}

export function usePostMarket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ name, bankrollId }: { name: string; bankrollId: string }) => postMarket(name, bankrollId),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['markets', vars.bankrollId] }),
  })
}

export function usePatchSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string; bankrollId?: string }) => patchSport(id, name),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['sports', vars.bankrollId] }),
  })
}

export function usePatchMarket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string; bankrollId?: string }) => patchMarket(id, name),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['markets', vars.bankrollId] }),
  })
}

// Update name or currency on an existing bankroll
export function usePatchBankroll() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; currency?: string; initialCapital?: number } }) => patchBankroll(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bankrolls'] }),
  })
}

export function useDeleteTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteTeam(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['teams', vars.bankrollId] }),
  })
}

export function useDeleteMatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteMatch(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['matches', vars.bankrollId] }),
  })
}

export function useDeleteBookmaker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteBookmaker(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['bookmakers', vars.bankrollId] }),
  })
}

export function useDeleteTipster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteTipster(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['tipsters', vars.bankrollId] }),
  })
}

export function useDeleteCompetition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteCompetition(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['competitions', vars.bankrollId] }),
  })
}

export function useDeleteSport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteSport(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['sports', vars.bankrollId] }),
  })
}

export function useDeleteMarket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, bankrollId }: { id: string; bankrollId: string }) => deleteMarket(id),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: ['markets', vars.bankrollId] }),
  })
}

export function useDeleteBet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteBet(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bets'] }),
  })
}
