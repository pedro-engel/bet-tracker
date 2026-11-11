import { createContext, useContext, useState, useEffect } from 'react'
import type { Bankroll } from '../api/types'
import { useUser } from '../hooks/useUser'

interface BankrollContextValue {
  activeBankroll: Bankroll | null
  setActiveBankroll: (b: Bankroll | null) => void
  userId: string | null
  bankrolls: Bankroll[]
}

const BankrollContext = createContext<BankrollContextValue>({
  activeBankroll: null,
  setActiveBankroll: () => {},
  userId: null,
  bankrolls: [],
})

// Provides the active bankroll and user identity to the whole app, persisted in localStorage
export function BankrollProvider({ children }: { children: React.ReactNode }) {
  const { userId, bankrolls, isLoading } = useUser()
  const [activeBankrollId, setActiveBankrollId] = useState<string | null>(
    () => localStorage.getItem('btActiveBankrollId'),
  )

  // Auto-select the sole bankroll when none is chosen yet
  useEffect(() => {
    if (isLoading) return
    if (!activeBankrollId && bankrolls.length === 1) {
      setActiveBankrollId(bankrolls[0].ID)
      localStorage.setItem('btActiveBankrollId', bankrolls[0].ID)
    }
  }, [isLoading, bankrolls.length, activeBankrollId])

  // Derive the active bankroll from live query data so refetches (e.g. after settling) update it
  const activeBankroll = activeBankrollId
    ? bankrolls.find(b => b.ID === activeBankrollId) ?? null
    : null

  // Update the selected bankroll ID and mirror it to localStorage
  const setActiveBankroll = (b: Bankroll | null) => {
    setActiveBankrollId(b?.ID ?? null)
    if (b) {
      localStorage.setItem('btActiveBankrollId', b.ID)
    } else {
      localStorage.removeItem('btActiveBankrollId')
    }
  }

  return (
    <BankrollContext.Provider value={{ activeBankroll, setActiveBankroll, userId, bankrolls }}>
      {children}
    </BankrollContext.Provider>
  )
}

// Hook to access the active bankroll anywhere in the app
export function useBankroll() {
  return useContext(BankrollContext)
}
