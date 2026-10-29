import { useState } from 'react'
import { Navigate, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useEntityStats } from '../hooks/useEntityStats'
import { filterMatches, computeSummary, matchupVenueFor } from '../lib/statsFilter'
import type { RecencyFilter, VenueFilter, SearchResult } from '../api/types'
import MatchupHeader from '../components/MatchupHeader'
import MatchupKpis from '../components/MatchupKpis'
import PeriodFilter from '../components/PeriodFilter'
import MatchTable from '../components/MatchTable'
import PredictionCard from '../components/PredictionCard'
import SearchInput from '../components/SearchInput'
import styles from './MatchupPage.module.css'

// Matchup page: head-to-head comparison with fixture-specific venue filtering and side-by-side KPIs
export default function MatchupPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const aId = parseInt(searchParams.get('a') ?? '0', 10)
  const bId = parseInt(searchParams.get('b') ?? '0', 10)

  const dataA = useEntityStats(aId)
  const dataB = useEntityStats(bId)
  const [recency, setRecency] = useState<RecencyFilter>('all')
  const [venue, setVenue] = useState<VenueFilter>('all')
  const [changeOverlay, setChangeOverlay] = useState<'a' | 'b' | null>(null)

  // Guard: redirect to search if either team ID is absent or non-numeric (Review Focus #5)
  if (aId === 0 || bId === 0) return <Navigate to="/" replace />

  const isLoading = dataA.isLoading || dataB.isLoading
  const isError = dataA.isError || dataB.isError

  if (isLoading) {
    return (
      <div className={styles.centered}>
        <span className={styles.statusText}>Carregando...</span>
      </div>
    )
  }

  if (isError || !dataA.data || !dataB.data) {
    return (
      <div className={styles.centered}>
        <button className={styles.backLink} onClick={() => navigate(-1)}>← Voltar</button>
        <span className={styles.statusText}>Erro ao carregar um dos times.</span>
        <Link to="/" className={styles.searchLink}>← Buscar</Link>
      </div>
    )
  }

  // Fixture-specific venue: team A is always the home side of this matchup
  const filteredA = filterMatches(dataA.data.matches, aId, recency, matchupVenueFor('left', venue))
  const filteredB = filterMatches(dataB.data.matches, bId, recency, matchupVenueFor('right', venue))
  const summaryA = computeSummary(filteredA)
  const summaryB = computeSummary(filteredB)

  const nameA = dataA.data.entity.name
  const nameB = dataB.data.entity.name

  // Swap team positions by exchanging a and b URL params
  function handleSwap(): void {
    setSearchParams({ a: String(bId), b: String(aId) })
  }

  // Replace one team in the URL params after the change overlay selection
  function handleChangeSelect(result: SearchResult): void {
    if (changeOverlay === 'a') {
      setSearchParams({ a: String(result.id), b: String(bId) })
    } else {
      setSearchParams({ a: String(aId), b: String(result.id) })
    }
    setChangeOverlay(null)
  }

  // Close overlay when clicking the semi-transparent backdrop
  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>): void {
    if (e.target === e.currentTarget) setChangeOverlay(null)
  }

  return (
    <div className={styles.page}>
      <MatchupHeader
        teamA={dataA.data.entity}
        teamB={dataB.data.entity}
        onSwap={handleSwap}
        onChangeA={() => setChangeOverlay('a')}
        onChangeB={() => setChangeOverlay('b')}
      />
      <PeriodFilter
        recency={recency}
        venue={venue}
        onRecencyChange={setRecency}
        onVenueChange={setVenue}
      />
      <MatchupKpis
        summaryA={summaryA}
        summaryB={summaryB}
        nameA={nameA}
        nameB={nameB}
      />

      <section className={styles.matchTables}>
        <div className={styles.tableSection}>
          <h2 className={styles.tableHeading}>{nameA}</h2>
          <MatchTable matches={filteredA} entityId={aId} />
        </div>
        <div className={styles.tableSection}>
          <h2 className={styles.tableHeading}>{nameB}</h2>
          <MatchTable matches={filteredB} entityId={bId} />
        </div>
      </section>

      <section className={styles.predictions}>
        <h2 className={styles.predictionsHeading}>PREVISÕES DE EVENTOS</h2>
        <div className={styles.predictionGrid}>
          <PredictionCard event={`${nameA} >5 cantos`} />
          <PredictionCard event={`${nameB} >5 cantos`} />
          <PredictionCard event="Total cantos >9.5" />
        </div>
      </section>

      {changeOverlay !== null && (
        <div className={styles.overlay} onClick={handleOverlayClick}>
          <div className={styles.overlayPanel}>
            <div className={styles.overlayHeader}>
              <span className={styles.overlayTitle}>
                {changeOverlay === 'a' ? `Trocar ${nameA}` : `Trocar ${nameB}`}
              </span>
              <button className={styles.closeBtn} onClick={() => setChangeOverlay(null)}>✕</button>
            </div>
            <SearchInput
              onSelect={handleChangeSelect}
            />
          </div>
        </div>
      )}
    </div>
  )
}
