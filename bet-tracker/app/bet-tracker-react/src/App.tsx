import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { BankrollProvider, useBankroll } from './context/BankrollContext'
import BankrollPicker from './components/BankrollPicker'
import Layout from './components/Layout'
import ListBets from './pages/ListBets'
import CreateBet from './pages/CreateBet'
import UpdateBet from './pages/UpdateBet'
import Dashboard from './pages/Dashboard'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
})

// Inner component that renders the full-screen picker when no bankroll is active
function AppContent() {
  const { activeBankroll } = useBankroll()
  return (
    <>
      {!activeBankroll && <BankrollPicker />}
      <Layout>
        <Routes>
          <Route path="/" element={<ListBets />} />
          <Route path="/create" element={<CreateBet />} />
          <Route path="/update/:id" element={<UpdateBet />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </>
  )
}

// Root component — wraps the app in QueryClientProvider, BrowserRouter, and BankrollProvider
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BankrollProvider>
          <AppContent />
        </BankrollProvider>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
