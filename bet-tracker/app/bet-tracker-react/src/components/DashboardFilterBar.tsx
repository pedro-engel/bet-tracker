import type { DashboardFilters } from '../lib/betStats'
import type { Tipster, Bookmaker, Competition } from '../api/types'
import styles from './DashboardFilterBar.module.css'

interface DashboardFilterBarProps {
  filters: DashboardFilters
  onChange: (f: DashboardFilters) => void
  tipsters: Tipster[]
  bookmakers: Bookmaker[]
  competitions: Competition[]
}

// Returns an ISO date string (YYYY-MM-DD) for n days ago from today
function nDaysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// Returns the first day of the current calendar month as YYYY-MM-DD
function startOfCurrentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

// Combined filter bar: date range inputs, preset shortcut buttons, and entity dropdowns
export default function DashboardFilterBar({
  filters,
  onChange,
  tipsters,
  bookmakers,
  competitions,
}: DashboardFilterBarProps) {
  // True when any entity filter is active
  const hasEntityFilter =
    filters.tipsterFilter !== undefined ||
    filters.bookmakerFilter !== undefined ||
    filters.championshipFilter !== undefined

  return (
    <div className={styles.bar}>
      {/* Date range inputs */}
      <div className={styles.dateRange}>
        <input
          type="date"
          className={styles.dateInput}
          value={filters.dateFrom ?? ''}
          aria-label="Data de início"
          onChange={e => onChange({ ...filters, dateFrom: e.target.value || null })}
        />
        <span className={styles.dateSep}>–</span>
        <input
          type="date"
          className={styles.dateInput}
          value={filters.dateTo ?? ''}
          aria-label="Data de fim"
          onChange={e => onChange({ ...filters, dateTo: e.target.value || null })}
        />
      </div>

      {/* Preset shortcut buttons */}
      <div className={styles.presets}>
        <button
          className={styles.preset}
          onClick={() => onChange({ ...filters, dateFrom: nDaysAgo(7), dateTo: null })}
        >
          7d
        </button>
        <button
          className={styles.preset}
          onClick={() => onChange({ ...filters, dateFrom: nDaysAgo(30), dateTo: null })}
        >
          30d
        </button>
        <button
          className={styles.preset}
          onClick={() => onChange({ ...filters, dateFrom: startOfCurrentMonth(), dateTo: null })}
        >
          Mês
        </button>
        <button
          className={styles.preset}
          onClick={() => onChange({ ...filters, dateFrom: null, dateTo: null })}
        >
          Tudo
        </button>
      </div>

      {/* Entity filter dropdowns */}
      <div className={styles.selects}>
        <select
          className={styles.select}
          value={filters.tipsterFilter ?? ''}
          onChange={e => onChange({ ...filters, tipsterFilter: e.target.value || undefined })}
        >
          <option value="">Tipster</option>
          {tipsters.map(t => (
            <option key={t.ID} value={t.ID}>{t.name}</option>
          ))}
        </select>

        <select
          className={styles.select}
          value={filters.bookmakerFilter ?? ''}
          onChange={e => onChange({ ...filters, bookmakerFilter: e.target.value || undefined })}
        >
          <option value="">Bookmaker</option>
          {bookmakers.map(b => (
            <option key={b.ID} value={b.ID}>{b.name}</option>
          ))}
        </select>

        <select
          className={styles.select}
          value={filters.championshipFilter ?? ''}
          onChange={e => onChange({ ...filters, championshipFilter: e.target.value || undefined })}
        >
          <option value="">Campeonato</option>
          {competitions.map(c => (
            <option key={c.ID} value={c.ID}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Clear entity filters — only shown when at least one entity filter is active */}
      {hasEntityFilter && (
        <button
          className={styles.clearBtn}
          onClick={() =>
            onChange({
              ...filters,
              tipsterFilter: undefined,
              bookmakerFilter: undefined,
              championshipFilter: undefined,
            })
          }
        >
          Limpar filtros
        </button>
      )}
    </div>
  )
}
