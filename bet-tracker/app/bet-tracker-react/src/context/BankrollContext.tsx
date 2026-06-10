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
  const [activeBankroll, setActiveBankrollState] = useState<Bankroll | null>(null)

  // Once bankrolls load, resolve the stored ID to a full Bankroll object
  useEffect(() => {
    if (isLoading) return
    const storedId = localStorage.getItem('btActiveBankrollId')
    const found = storedId ? bankrolls.find(b => b.ID === storedId) ?? null : null
    // Auto-select if only one bankroll and nothing stored
    if (!found && bankrolls.length === 1) {
      setActiveBankrollState(bankrolls[0])
      localStorage.setItem('btActiveBankrollId', bankrolls[0].ID)
    } else {
      setActiveBankrollState(found)
    }
  }, [isLoading, bankrolls.length])

  const setActiveBankroll = (b: Bankroll | null) => {
    setActiveBankrollState(b)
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
