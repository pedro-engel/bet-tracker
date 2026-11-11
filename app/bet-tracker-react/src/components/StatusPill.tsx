import type { BetResult } from '../api/types'
import styles from './StatusPill.module.css'

interface Props {
  result: BetResult
}

const LABELS: Record<BetResult, string> = {
  PENDING: 'PENDING',
  WIN: 'WIN',
  LOSS: 'LOSS',
  VOID: 'VOID',
  HALF_WIN: '½ WIN',
  HALF_LOSS: '½ LOSS',
  CANCELLED: 'VOID',
}

// Color-coded result badge using CSS custom properties per result state
export default function StatusPill({ result }: Props) {
  return (
    <span
      className={styles.pill}
      style={{
        backgroundColor: `var(--result-${result.toLowerCase().replace('_', '_')}-bg)`,
        color: `var(--result-${result.toLowerCase().replace('_', '_')}-text)`,
      }}
    >
      {LABELS[result]}
    </span>
  )
}
