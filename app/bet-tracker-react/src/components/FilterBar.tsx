import { type BetFilters } from '../hooks/useBets'
import type { Bet, BetResult, BetType, Bookmaker, Tipster, Competition } from '../api/types'
import SelectInput from './SelectInput'
import Button from './Button'
import styles from './FilterBar.module.css'

const ALL_RESULTS: BetResult[] = ['PENDING', 'WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED']
const ALL_TYPES: BetType[] = ['SINGLE', 'MULTIPLE']

interface Props {
  filters: BetFilters
  onChange: (f: BetFilters) => void
  bets: Bet[]
  // Optional entity lists — when provided, chips show names instead of IDs
  bookmakers?: Bookmaker[]
  tipsters?: Tipster[]
  competitions?: Competition[]
}

// Filter controls for result status, bookmaker, and bet type; plus entity-ID chips from URL params
export default function FilterBar({ filters, onChange, bets, bookmakers, tipsters, competitions }: Props) {
  const bookmakerNames = [...new Set(bets.map(b => b.bookmaker?.name).filter(Boolean))] as string[]

  const clear = () => onChange({ result: '', bookmakerName: '', betType: '', bookmaker_ID: undefined, tipster_ID: undefined, championship_ID: undefined })
  const hasFilters = !!(filters.result || filters.bookmakerName || filters.betType || filters.bookmaker_ID || filters.tipster_ID || filters.championship_ID)

  // Resolve entity names from the passed-in lists (fallback to the raw ID if list not loaded yet)
  const bookmakerId = filters.bookmaker_ID
  const bookmakerLabel = bookmakerId
    ? (bookmakers?.find(b => b.ID === bookmakerId)?.name ?? bookmakerId)
    : null
  const tipstersId = filters.tipster_ID
  const tipsterLabel = tipstersId
    ? (tipsters?.find(t => t.ID === tipstersId)?.name ?? tipstersId)
    : null
  const champId = filters.championship_ID
  const champLabel = champId
    ? (competitions?.find(c => c.ID === champId)?.name ?? champId)
    : null

  return (
    <div className={styles.bar}>
      <SelectInput
        label="Result"
        value={filters.result ?? ''}
        onChange={e => onChange({ ...filters, result: e.target.value as BetResult | '' })}
        data-testid="filter-result"
      >
        <option value="">All Results</option>
        {ALL_RESULTS.map(r => (
          <option key={r} value={r}>{r.replace('_', ' ')}</option>
        ))}
      </SelectInput>

      <SelectInput
        label="Bookmaker"
        value={filters.bookmakerName ?? ''}
        onChange={e => onChange({ ...filters, bookmakerName: e.target.value })}
      >
        <option value="">All Bookmakers</option>
        {bookmakerNames.map(n => (
          <option key={n} value={n}>{n}</option>
        ))}
      </SelectInput>

      <SelectInput
        label="Type"
        value={filters.betType ?? ''}
        onChange={e => onChange({ ...filters, betType: e.target.value as BetType | '' })}
      >
        <option value="">All Types</option>
        {ALL_TYPES.map(t => (
          <option key={t} value={t}>{t}</option>
        ))}
      </SelectInput>

      {/* Entity-ID filter chips — shown when navigating from management pages */}
      {bookmakerLabel && (
        <span className={styles.chip}>
          Bookmaker: {bookmakerLabel}
          <button className={styles.chipRemove} onClick={() => onChange({ ...filters, bookmaker_ID: undefined })} aria-label="Remove bookmaker filter">✕</button>
        </span>
      )}
      {tipsterLabel && (
        <span className={styles.chip}>
          Tipster: {tipsterLabel}
          <button className={styles.chipRemove} onClick={() => onChange({ ...filters, tipster_ID: undefined })} aria-label="Remove tipster filter">✕</button>
        </span>
      )}
      {champLabel && (
        <span className={styles.chip}>
          Campeonato: {champLabel}
          <button className={styles.chipRemove} onClick={() => onChange({ ...filters, championship_ID: undefined })} aria-label="Remove championship filter">✕</button>
        </span>
      )}

      {hasFilters && (
        <div className={styles.clearWrapper}>
          <Button variant="accent-text" size="sm" onClick={clear}>
            [CLEAR]
          </Button>
        </div>
      )}
    </div>
  )
}
