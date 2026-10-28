import type { Period } from '../lib/betStats'
import styles from './PeriodToggle.module.css'

interface Props {
  value: Period
  onChange: (period: Period) => void
}

// Maps Period values to their Portuguese display labels
const LABELS: { value: Period; label: string }[] = [
  { value: 'ALL', label: 'Tudo' },
  { value: '30D', label: '30 dias' },
  { value: '7D', label: '7 dias' },
]

// Segmented period toggle — renders a button group for filtering by time window
export default function PeriodToggle({ value, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Período">
      {LABELS.map((item) => (
        <button
          key={item.value}
          type="button"
          className={[styles.btn, value === item.value ? styles.active : ''].join(' ')}
          onClick={() => onChange(item.value)}
          aria-pressed={value === item.value}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
