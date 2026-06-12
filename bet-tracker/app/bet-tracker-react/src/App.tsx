import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { BankrollProvider, useBankroll } from './context/BankrollContext'
import BankrollPicker from './components/BankrollPicker'
import Layout from './components/Layout'
import ListBets from './pages/ListBets'
import CreateBet from './pages/CreateBet'
import UpdateBet from './pages/UpdateBet'
import BookmakersPage from './pages/BookmakersPage'
import TipstersPage from './pages/TipstersPage'
import TeamsPage from './pages/TeamsPage'
import CompetitionsPage from './pages/CompetitionsPage'
import SportsPage from './pages/SportsPage'
import MarketsPage from './pages/MarketsPage'
import MatchesPage from './pages/MatchesPage'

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
          <Route path="/bookmakers" element={<BookmakersPage />} />
          <Route path="/tipsters" element={<TipstersPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/competitions" element={<CompetitionsPage />} />
          <Route path="/sports" element={<SportsPage />} />
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/matches" element={<MatchesPage />} />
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
