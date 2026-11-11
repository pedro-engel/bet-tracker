import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { BetResult } from '../api/types'
import styles from './RecentFormChart.module.css'

interface Props {
  series: { index: number; cumulative: number }[]
  results: BetResult[]
  cold: { losses: number; of: number; isCold: boolean }
}

// Each point in the recharts dataset — tail is null outside the descending segment
interface ChartPoint {
  index: number
  cumulative: number
  tail: number | null
}

// Short display label for each result type in the results strip
const PILL_LABELS: Record<BetResult, string> = {
  WIN: 'W',
  LOSS: 'L',
  HALF_WIN: '½W',
  HALF_LOSS: '½L',
  VOID: 'V',
  PENDING: 'P',
  CANCELLED: 'C',
}

// Formats a cumulative profit value as BRL currency (e.g. R$12.34 or -R$5.00)
function formatCumulative(value: number): string {
  const abs = Math.abs(value).toFixed(2)
  return value < 0 ? `-R$${abs}` : `R$${abs}`
}

// Returns the start index of the last trailing descending segment in the series
function findTailStart(series: { cumulative: number }[]): number {
  if (series.length <= 1) return series.length
  let i = series.length - 1
  while (i > 0 && series[i].cumulative < series[i - 1].cumulative) {
    i--
  }
  return i
}

// Renders a recharts area chart of cumulative profit with cold-streak banner and results strip
export default function RecentFormChart({ series, results, cold }: Props) {
  // Empty state — no settled bets available yet
  if (series.length === 0) {
    return (
      <div className={styles.empty}>
        <span className={styles.emptyText}>Sem apostas liquidadas</span>
      </div>
    )
  }

  const tailStart = findTailStart(series)
  // A visible tail requires at least one descending step (two points connected in red)
  const hasTail = tailStart < series.length - 1

  // Build chart data with 'tail' key — null outside the descending segment
  const chartData: ChartPoint[] = series.map((pt, i) => ({
    index: pt.index,
    cumulative: pt.cumulative,
    tail: hasTail && i >= tailStart ? pt.cumulative : null,
  }))

  return (
    <div className={styles.root}>
      {cold.isCold && (
        <div className={styles.coldBanner}>
          ⚠ Em queda — {cold.losses} das últimas {cold.of} perdidas.
        </div>
      )}

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height={180}>
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 4, left: 8 }}>
            <defs>
              <linearGradient id="rfcAccentFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#b45309" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#b45309" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="index" hide />
            <YAxis hide />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                // Show only the cumulative value — suppress the tail overlay entry
                const entry = (payload as Array<{ dataKey: string; value: number }>)
                  .find(p => p.dataKey === 'cumulative')
                if (!entry) return null
                return (
                  <div className={styles.tooltip}>
                    {formatCumulative(entry.value)}
                  </div>
                )
              }}
            />
            {/* Main area — full series in accent color */}
            <Area
              type="monotone"
              dataKey="cumulative"
              stroke="#b45309"
              strokeWidth={2}
              fill="url(#rfcAccentFill)"
              dot={false}
              activeDot={{ r: 3, stroke: '#b45309', fill: '#b45309' }}
            />
            {/* Descending tail overlay in loss-red */}
            {hasTail && (
              <Line
                type="monotone"
                dataKey="tail"
                stroke="#7f1d1d"
                strokeWidth={2.5}
                dot={false}
                connectNulls={false}
                activeDot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {results.length > 0 && (
        <div className={styles.strip}>
          {results.map((result, i) => (
            // Each pill uses --result-*-bg and --result-*-text tokens for styling
            <span
              key={i}
              className={styles.pill}
              style={{
                backgroundColor: `var(--result-${result.toLowerCase()}-bg)`,
                color: `var(--result-${result.toLowerCase()}-text)`,
              }}
            >
              {PILL_LABELS[result]}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
