import type { EntitySummary } from '../api/types'
import styles from './KpiRow.module.css'

interface KpiRowProps {
  summary: EntitySummary
}

// Five KPI tiles showing per-match averages that update when filters change
export default function KpiRow({ summary }: KpiRowProps) {
  const tiles = [
    { label: 'CANTOS', value: summary.avg_corners },
    { label: 'CARTÕES AM', value: summary.avg_yellow_cards },
    { label: 'FALTAS', value: summary.avg_fouls },
    { label: 'POSSE %', value: summary.avg_possession },
    { label: 'CHUTES', value: summary.avg_shots_on_target },
  ]

  return (
    <div className={styles.row}>
      {tiles.map(tile => (
        <div key={tile.label} className={styles.tile}>
          <span className={styles.label}>{tile.label}</span>
          <span className={styles.value}>{tile.value.toFixed(1)}</span>
        </div>
      ))}
    </div>
  )
}
