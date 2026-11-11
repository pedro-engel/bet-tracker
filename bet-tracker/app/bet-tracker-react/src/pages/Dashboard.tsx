import { useState } from 'react'
import { useBankroll } from '../context/BankrollContext'
import { useBets } from '../hooks/useBets'
import { computeDashboardStats, type Period } from '../lib/betStats'
import KpiTile from '../components/KpiTile'
import PeriodToggle from '../components/PeriodToggle'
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

// Dashboard page — shows KPI row, period toggle, and placeholder slots for chart + tables
export default function Dashboard() {
  const { activeBankroll } = useBankroll()
  const [period, setPeriod] = useState<Period>('30D')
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

  const stats = computeDashboardStats(allBets, activeBankroll, { dateFrom: null, dateTo: null })
  const { kpis } = stats
  const isEmpty = allBets.length === 0

  return (
    <div className={styles.page}>
      {/* Header row: title, bankroll badge, period toggle */}
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>DASHBOARD</h1>
          <span className={styles.bankrollBadge}>{activeBankroll.name}</span>
        </div>
        <PeriodToggle value={period} onChange={setPeriod} />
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

      {/* 2×2 breakdown tables — by championship, tipster, market, bet type */}
      <div className={styles.tablesSlot}>
        <BreakdownTable title="Por campeonato" rows={stats.breakdowns.championship} />
        <BreakdownTable title="Por tipster" rows={stats.breakdowns.tipster} />
        <BreakdownTable title="Por mercado" rows={stats.breakdowns.market} />
        <BreakdownTable title="Por tipo de aposta" rows={stats.breakdowns.betType} />
      </div>
    </div>
  )
}
