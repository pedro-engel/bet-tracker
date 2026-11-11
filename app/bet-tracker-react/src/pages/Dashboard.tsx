import { useState } from 'react'
import { useBankroll } from '../context/BankrollContext'
import { useBets } from '../hooks/useBets'
import { useReferenceData } from '../hooks/useReferenceData'
import { computeDashboardStats, type DashboardFilters } from '../lib/betStats'
import KpiTile from '../components/KpiTile'
import DashboardFilterBar from '../components/DashboardFilterBar'
import RecentFormChart from '../components/RecentFormChart'
import BreakdownTable from '../components/BreakdownTable'
import styles from './Dashboard.module.css'

// Formats a profit/progression number as BRL currency (e.g. R$12.34 or -R$5.00)
function formatCurrency(value: number): string {
  const abs = Math.abs(value).toFixed(2)
  return value < 0 ? `-R$${abs}` : `R$${abs}`
}

// Formats a ROI decimal (0–1 range) as a percentage string with sign (e.g. +4.5% or -2.1%)
function formatPct(value: number): string {
  const pct = (value * 100).toFixed(1)
  return value >= 0 ? `+${pct}%` : `${pct}%`
}

// Returns the KPI tone for profit/progression values
function profitTone(value: number): 'pos' | 'neg' | 'neutral' {
  if (value > 0) return 'pos'
  if (value < 0) return 'neg'
  return 'neutral'
}

// Returns an ISO date string (YYYY-MM-DD) for n days ago from today
function nDaysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// Dashboard page — shows KPI row, filter bar, and breakdown tables
export default function Dashboard() {
  const { activeBankroll } = useBankroll()
  const { tipsters, bookmakers, competitions } = useReferenceData()

  // Default: last 30 days, no entity filters
  const [filters, setFilters] = useState<DashboardFilters>({
    dateFrom: nDaysAgo(30),
    dateTo: null,
  })

  const { allBets, isLoading, isError } = useBets({}, activeBankroll?.ID)

  // No active bankroll — BankrollPicker handles the full-screen prompt
  if (!activeBankroll) return null

  if (isLoading) {
    return (
      <div className={styles.state}>
        <span className={styles.stateText}>LOADING...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className={styles.state}>
        <span className={styles.stateError}>ERROR LOADING DATA</span>
        <span className={styles.stateHint}>Ensure CAP backend is running on port 4004</span>
      </div>
    )
  }

  const stats = computeDashboardStats(allBets, activeBankroll, filters)
  const { kpis } = stats
  const isEmpty = allBets.length === 0

  return (
    <div className={styles.page}>
      {/* Header row: title, bankroll badge, filter bar */}
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>DASHBOARD</h1>
          <span className={styles.bankrollBadge}>{activeBankroll.name}</span>
        </div>
        <DashboardFilterBar
          filters={filters}
          onChange={setFilters}
          tipsters={tipsters}
          bookmakers={bookmakers}
          competitions={competitions}
        />
      </div>

      {/* KPI row */}
      <div className={styles.kpiRow}>
        <KpiTile
          label="Apostas"
          value={String(kpis.betCount)}
          tone="neutral"
        />
        <KpiTile
          label="Lucro"
          value={isEmpty ? `R$0.00` : formatCurrency(kpis.profit)}
          tone={isEmpty ? 'neutral' : profitTone(kpis.profit)}
        />
        <KpiTile
          label="ROI"
          value={isEmpty ? `+0.0%` : formatPct(kpis.roi)}
          tone={isEmpty ? 'neutral' : profitTone(kpis.roi)}
        />
        <KpiTile
          label="Progressão (total)"
          value={isEmpty ? `R$0.00` : formatCurrency(kpis.progression)}
          tone={isEmpty ? 'neutral' : profitTone(kpis.progression)}
        />
      </div>

      {/* Recent form chart — recharts area chart + cold banner + results strip */}
      <div className={styles.chartSlot}>
        <div className={styles.recentFormCard}>
          <h2 className={styles.sectionTitle}>Forma Recente</h2>
          <RecentFormChart
            series={stats.recent.series}
            results={stats.recent.results}
            cold={stats.recent.cold}
          />
        </div>
      </div>

      {/* 3+2 breakdown tables — championship/tipster/bookmaker row, then market/betType row */}
      <div className={styles.tablesSlot}>
        <BreakdownTable
          title="Por campeonato"
          rows={stats.breakdowns.championship}
          onRowClick={row =>
            setFilters(f => ({
              ...f,
              championshipFilter:
                row.key === '—'
                  ? undefined
                  : f.championshipFilter === row.key
                    ? undefined
                    : row.key,
            }))
          }
        />
        <BreakdownTable
          title="Por tipster"
          rows={stats.breakdowns.tipster}
          onRowClick={row =>
            setFilters(f => ({
              ...f,
              tipsterFilter:
                row.key === '—'
                  ? undefined
                  : f.tipsterFilter === row.key
                    ? undefined
                    : row.key,
            }))
          }
        />
        <BreakdownTable
          title="Por bookmaker"
          rows={stats.breakdowns.bookmaker}
          onRowClick={row =>
            setFilters(f => ({
              ...f,
              bookmakerFilter:
                row.key === '—'
                  ? undefined
                  : f.bookmakerFilter === row.key
                    ? undefined
                    : row.key,
            }))
          }
        />
        <BreakdownTable title="Por mercado" rows={stats.breakdowns.market} />
        <BreakdownTable title="Por tipo de aposta" rows={stats.breakdowns.betType} />
      </div>
    </div>
  )
}
