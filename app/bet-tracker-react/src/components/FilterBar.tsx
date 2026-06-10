import { type BetFilters } from '../hooks/useBets'
import type { Bet, BetResult, BetType } from '../api/types'
import SelectInput from './SelectInput'
import Button from './Button'
import styles from './FilterBar.module.css'

const ALL_RESULTS: BetResult[] = ['PENDING', 'WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED']
const ALL_TYPES: BetType[] = ['SINGLE', 'MULTIPLE', 'SYSTEM']

interface Props {
  filters: BetFilters
  onChange: (f: BetFilters) => void
  bets: Bet[]
}

// Filter controls for result status, bookmaker, and bet type
export default function FilterBar({ filters, onChange, bets }: Props) {
  const bookmakerNames = [...new Set(bets.map(b => b.bookmaker?.name).filter(Boolean))] as string[]

  const clear = () => onChange({ result: '', bookmakerName: '', betType: '' })
  const hasFilters = !!(filters.result || filters.bookmakerName || filters.betType)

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
