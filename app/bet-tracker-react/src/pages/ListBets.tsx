import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useBets, type BetFilters } from '../hooks/useBets'
import { useBankroll } from '../context/BankrollContext'
import { useReferenceData } from '../hooks/useReferenceData'
import FilterBar from '../components/FilterBar'
import BetRow from '../components/BetRow'
import Button from '../components/Button'
import styles from './ListBets.module.css'

// Column template shared between header and each BetRow — no separate actions column
const COLUMNS = '18px minmax(140px,1fr) 80px 110px 110px 70px 70px 80px 80px 140px'

const HEADERS = [
  '', 'SELECTION', 'TYPE', 'BOOKMAKER', 'TIPSTER',
  'STAKE', 'ODDS', 'RETURN', 'RESULT', 'DATE'
]

// Main bets listing page with filter bar, expandable rows, and settle/edit actions
export default function ListBets() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState<BetFilters>({
    bookmaker_ID:    searchParams.get('bookmaker')    ?? undefined,
    tipster_ID:      searchParams.get('tipster')      ?? undefined,
    championship_ID: searchParams.get('championship') ?? undefined,
  })
  const { activeBankroll } = useBankroll()
  const { bets, total, page, pageCount, setPage, isLoading, isError } = useBets(filters, activeBankroll?.ID)
  const { bookmakers, tipsters, competitions } = useReferenceData()

  // Reset to the first page whenever the filters change
  const updateFilters = (f: BetFilters) => {
    setFilters(f)
    setPage(0)
  }

  if (isLoading) {
    return (
      <div className={styles.state}>
        <span className={styles.stateText}>LOADING BETS...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className={styles.state}>
        <span className={styles.stateError}>ERROR LOADING BETS</span>
        <span className={styles.stateHint}>Ensure CAP backend is running on port 4004</span>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>BET TRACKER</h1>
          {activeBankroll && (
            <span className={styles.bankrollBadge}>{activeBankroll.name}</span>
          )}
          <span className={styles.count}>{total} total</span>
        </div>
        <div className={styles.headerActions}>
          <FilterBar filters={filters} onChange={updateFilters} bets={bets}
            bookmakers={bookmakers} tipsters={tipsters} competitions={competitions} />
          <Button variant="primary" size="sm" onClick={() => navigate('/create')}>
            + NEW BET
          </Button>
        </div>
      </div>

      <div className={styles.tableWrapper} data-testid="bets-table">
        <div
          className={styles.tableHeader}
          style={{ gridTemplateColumns: COLUMNS }}
        >
          {HEADERS.map((h, i) => (
            <span key={i} className={styles.headerCell}>{h}</span>
          ))}
        </div>

        {bets.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyText}>NO BETS FOUND</span>
            {Object.values(filters).some(Boolean) && (
              <span className={styles.emptyHint}>Try clearing the filters</span>
            )}
          </div>
        ) : (
          bets.map(bet => (
            <BetRow key={bet.ID} bet={bet} columns={COLUMNS} />
          ))
        )}
      </div>

      {pageCount > 1 && (
        <div className={styles.pager} data-testid="pager">
          <Button
            variant="ghost"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(Math.max(0, page - 1))}
          >
            ← PREV
          </Button>
          <span className={styles.pagerInfo}>
            Page {page + 1} / {pageCount}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= pageCount - 1}
            onClick={() => setPage(Math.min(pageCount - 1, page + 1))}
          >
            NEXT →
          </Button>
        </div>
      )}
    </div>
  )
}
