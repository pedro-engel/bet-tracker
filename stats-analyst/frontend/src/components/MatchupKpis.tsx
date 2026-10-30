import type { EntitySummary } from '../api/types'
import styles from './MatchupKpis.module.css'

interface MatchupKpisProps {
  summaryA: EntitySummary
  summaryB: EntitySummary
  nameA: string
  nameB: string
}

interface KpiDef {
  field: keyof Pick<EntitySummary, 'avg_corners' | 'avg_yellow_cards' | 'avg_fouls' | 'avg_possession' | 'avg_shots_on_target'>
  label: string
  neutral: boolean
}

const KPI_DEFS: KpiDef[] = [
  { field: 'avg_corners', label: 'CANTOS', neutral: false },
  { field: 'avg_yellow_cards', label: 'CARTÕES AM', neutral: false },
  { field: 'avg_fouls', label: 'FALTAS', neutral: true },
  { field: 'avg_possession', label: 'POSSE %', neutral: true },
  { field: 'avg_shots_on_target', label: 'CHUTES', neutral: false },
]

// Side-by-side KPI comparison: higher value lit in accent; possession and fouls are neutral (no highlight)
export default function MatchupKpis({ summaryA, summaryB, nameA, nameB }: MatchupKpisProps) {
  return (
    <div className={styles.container}>
      <div className={styles.nameRow}>
        <span className={styles.teamNameA}>{nameA}</span>
        <span className={styles.vs}>vs</span>
        <span className={styles.teamNameB}>{nameB}</span>
      </div>
      {KPI_DEFS.map(({ field, label, neutral }) => {
        const valA = summaryA[field]
        const valB = summaryB[field]
        const aHigher = !neutral && valA > valB
        const bHigher = !neutral && valB > valA
        return (
          <div key={field} className={styles.row}>
            <span className={aHigher ? styles.valAccentLeft : styles.valLeft}>{valA.toFixed(1)}</span>
            <span className={styles.label}>{label}</span>
            <span className={bHigher ? styles.valAccentRight : styles.valRight}>{valB.toFixed(1)}</span>
          </div>
        )
      })}
    </div>
  )
}
