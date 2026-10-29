import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Single shared QueryClient for the entire app
const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<div>Search</div>} />
          <Route path="/team/:id" element={<div>Team</div>} />
          <Route path="/matchup" element={<div>Matchup</div>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
