import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useEntityStats } from '../hooks/useEntityStats'
import { filterMatches, computeSummary } from '../lib/statsFilter'
import type { RecencyFilter, VenueFilter, SearchResult } from '../api/types'
import TeamHeader from '../components/TeamHeader'
import PeriodFilter from '../components/PeriodFilter'
import KpiRow from '../components/KpiRow'
import MatchTable from '../components/MatchTable'
import PredictionCard from '../components/PredictionCard'
import SearchInput from '../components/SearchInput'
import styles from './TeamPage.module.css'

const PREDICTION_EVENTS = ['>5 cantos', '>2 cartões amarelos', 'Ambas marcam'] as const

// Primary research page: filter-driven KPIs, match history with pair stats, and prediction placeholders
export default function TeamPage() {
  const { id } = useParams<{ id: string }>()
  const entityId = parseInt(id ?? '0', 10)
  const { data, isLoading, isError } = useEntityStats(entityId)
  const [recency, setRecency] = useState<RecencyFilter>('all')
  const [venue, setVenue] = useState<VenueFilter>('all')
  const [compareOpen, setCompareOpen] = useState(false)
  const navigate = useNavigate()

  const filteredMatches = data ? filterMatches(data.matches, entityId, recency, venue) : []
  const filteredSummary = computeSummary(filteredMatches)

  // Navigate to matchup page with selected opponent entity
  function handleCompareSelect(result: SearchResult): void {
    navigate(`/matchup?a=${entityId}&b=${result.id}`)
  }

  // Close overlay when clicking the semi-transparent backdrop
  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>): void {
    if (e.target === e.currentTarget) setCompareOpen(false)
  }

  if (isLoading) {
    return (
      <div className={styles.centered}>
        <span className={styles.statusText}>Carregando...</span>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className={styles.centered}>
        <button className={styles.backLink} onClick={() => navigate(-1)}>← Voltar</button>
        <span className={styles.statusText}>Erro ao carregar dados. Verifique o backend.</span>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <TeamHeader
        name={data.entity.name}
        logo={data.entity.logo}
        onBack={() => navigate(-1)}
        onCompare={() => setCompareOpen(true)}
      />
      <PeriodFilter
        recency={recency}
        venue={venue}
        onRecencyChange={setRecency}
        onVenueChange={setVenue}
      />
      <KpiRow summary={filteredSummary} />
      <MatchTable matches={filteredMatches} entityId={entityId} />
      <section className={styles.predictions}>
        <h2 className={styles.predictionsHeading}>PREVISÕES DE EVENTOS</h2>
        <div className={styles.predictionGrid}>
          {PREDICTION_EVENTS.map(event => (
            <PredictionCard key={event} event={event} />
          ))}
        </div>
      </section>

      {compareOpen && (
        <div className={styles.overlay} onClick={handleOverlayClick}>
          <div className={styles.overlayPanel}>
            <div className={styles.overlayHeader}>
              <span className={styles.overlayTitle}>Comparar com...</span>
              <button className={styles.closeBtn} onClick={() => setCompareOpen(false)}>✕</button>
            </div>
            <SearchInput onSelect={handleCompareSelect} />
          </div>
        </div>
      )}
    </div>
  )
}
