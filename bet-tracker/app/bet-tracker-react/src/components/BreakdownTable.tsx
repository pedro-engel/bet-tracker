import type { DimRow } from '../lib/betStats'
import styles from './BreakdownTable.module.css'

interface Props {
  title: string
  rows: DimRow[]
  valueLabel?: string
}

// Formats a profit value with sign and R$ prefix (positive → +R$x.xx, negative → -R$x.xx)
function fmtProfit(value: number): string {
  if (value === 0) return 'R$0.00'
  const abs = Math.abs(value).toFixed(2)
  return value < 0 ? `-R$${abs}` : `+R$${abs}`
}

// Formats a ROI decimal (0–1 range) as a signed percentage string (e.g. +4.5% or -2.1%)
function fmtRoi(value: number): string {
  if (value === 0) return '0.0%'
  const pct = (value * 100).toFixed(1)
  return value > 0 ? `+${pct}%` : `${pct}%`
}

// Breakdown dimension table — columns: name, #bets, profit (R$), ROI (%)
export default function BreakdownTable({ title, rows, valueLabel = 'Lucro' }: Props) {
  return (
    <div className={styles.card}>
      <h3 className={styles.title}>{title}</h3>
      {rows.length === 0 ? (
        <p className={styles.empty}>Sem dados</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Nome</th>
              <th className={`${styles.th} ${styles.right}`}>#</th>
              <th className={`${styles.th} ${styles.right}`}>{valueLabel}</th>
              <th className={`${styles.th} ${styles.right}`}>ROI</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              // Rows with negative profit get red text and a red left border
              const isNeg = row.profit < 0
              return (
                <tr key={row.key} className={isNeg ? styles.rowNeg : styles.rowNeutral}>
                  <td className={styles.td}>{row.label}</td>
                  <td className={`${styles.td} ${styles.right}`}>{row.bets}</td>
                  <td className={`${styles.td} ${styles.right}`}>{fmtProfit(row.profit)}</td>
                  <td className={`${styles.td} ${styles.right}`}>{fmtRoi(row.roi)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
