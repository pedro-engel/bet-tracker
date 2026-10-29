import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import SearchPage from './pages/SearchPage'

// Single shared QueryClient for the entire app
const queryClient = new QueryClient()

// Root component: provides QueryClient and browser router, declares all app routes
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/team/:id" element={<div>Team</div>} />
          <Route path="/matchup" element={<div>Matchup</div>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
