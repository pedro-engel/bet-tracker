import styles from './KpiTile.module.css'

interface Props {
  label: string
  value: string
  tone?: 'pos' | 'neg' | 'neutral'
}

// Single KPI card — label in muted uppercase, value in serif display font, toned by outcome
export default function KpiTile({ label, value, tone = 'neutral' }: Props) {
  return (
    <div className={[styles.tile, styles[tone]].join(' ')}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
    </div>
  )
}
